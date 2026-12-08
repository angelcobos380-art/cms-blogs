from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlmodel import Session, select

from app.core.database import Post, PostViewDaily, Project, Site, get_session
from app.core.security import apply_owner_filter, assert_owner, get_current_user
from app.core.utils import slugify
from app.schemas.site import SiteCreate, SiteResponse, SiteUpdate

router = APIRouter(prefix="/sites", tags=["Sites"])


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _slug_exists(session: Session, slug: str, exclude_id: Optional[str] = None) -> bool:
    stmt = select(Site).where(Site.slug == slug)
    if exclude_id:
        stmt = stmt.where(Site.site_id != exclude_id)
    return session.exec(stmt).first() is not None


@router.get("", response_model=List[SiteResponse])
def list_sites(
    session: Session = Depends(get_session),
    current_user: dict = Depends(get_current_user),
):
    sites = session.exec(apply_owner_filter(select(Site), Site, current_user)).all()
    return sorted(sites, key=lambda s: s.created_at)


@router.post("", response_model=SiteResponse, status_code=status.HTTP_201_CREATED)
def create_site(
    site_in: SiteCreate,
    session: Session = Depends(get_session),
    current_user: dict = Depends(get_current_user),
):
    resolved_slug = slugify(site_in.slug or site_in.name)
    if not resolved_slug:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="El nombre o slug proporcionado no es válido.",
        )
    if _slug_exists(session, resolved_slug):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Ya existe un sitio con ese slug.",
        )

    site = Site(
        owner_id=current_user.get("sub"),
        name=site_in.name.strip(),
        slug=resolved_slug,
        domain=site_in.domain.strip() if site_in.domain else None,
        webhook_url=site_in.webhook_url.strip() if site_in.webhook_url else None,
        is_active=site_in.is_active,
    )
    session.add(site)
    session.commit()
    session.refresh(site)
    return site


@router.put("/{site_id}", response_model=SiteResponse)
def update_site(
    site_id: str,
    site_in: SiteUpdate,
    session: Session = Depends(get_session),
    current_user: dict = Depends(get_current_user),
):
    site = session.get(Site, site_id)
    assert_owner(site, current_user, "Sitio no encontrado.")

    fields = site_in.model_fields_set
    if "name" in fields and site_in.name is not None:
        site.name = site_in.name.strip()
    if "domain" in fields:
        site.domain = site_in.domain.strip() if site_in.domain else None
    if "webhook_url" in fields:
        site.webhook_url = site_in.webhook_url.strip() if site_in.webhook_url else None
    if "is_active" in fields and site_in.is_active is not None:
        site.is_active = site_in.is_active

    site.updated_at = _now()
    session.add(site)
    session.commit()
    session.refresh(site)
    return site


@router.delete("/{site_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_site(
    site_id: str,
    session: Session = Depends(get_session),
    current_user: dict = Depends(get_current_user),
):
    site = session.get(Site, site_id)
    assert_owner(site, current_user, "Sitio no encontrado.")

    for post in session.exec(select(Post).where(Post.site_id == site_id)).all():
        post.site_id = None
        session.add(post)

    for project in session.exec(select(Project).where(Project.site_id == site_id)).all():
        project.site_id = None
        session.add(project)

    for daily in session.exec(select(PostViewDaily).where(PostViewDaily.site_id == site_id)).all():
        daily.site_id = None
        session.add(daily)

    session.delete(site)
    session.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
