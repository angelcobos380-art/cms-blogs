import os

import pytest

os.environ["SECRET_KEY"] = "test-secret-key-at-least-32-characters-long"
os.environ["ADMIN_EMAIL"] = "admin@example.com"
os.environ["ADMIN_PASSWORD"] = "SuperSecret123!"
os.environ["CORS_ORIGINS"] = "http://localhost:5173,http://localhost:4321"
os.environ["STORAGE_BACKEND"] = "local"


@pytest.fixture()
def client(tmp_path):
    db_file = tmp_path / "test_multisite.db"
    uploads_dir = tmp_path / "uploads"
    uploads_dir.mkdir()

    os.environ["DATABASE_URL"] = f"sqlite:///{db_file}"
    os.environ["MEDIA_LOCAL_DIR"] = str(uploads_dir)

    from fastapi.testclient import TestClient
    from sqlmodel import SQLModel, create_engine

    import app.core.config as config_mod
    import app.core.database as db_mod
    from app.main import app as fastapi_app

    config_mod.settings.DATABASE_URL = f"sqlite:///{db_file}"
    config_mod.settings.MEDIA_LOCAL_DIR = str(uploads_dir)
    db_mod.engine = create_engine(
        config_mod.settings.DATABASE_URL,
        connect_args={"check_same_thread": False},
    )
    SQLModel.metadata.create_all(db_mod.engine)
    db_mod.seed_admin()
    db_mod.seed_default_template()

    with TestClient(fastapi_app) as tc:
        yield tc


def _auth_headers(client):
    resp = client.post(
        "/api/v1/auth/login",
        json={"email": "admin@example.com", "password": "SuperSecret123!"},
    )
    assert resp.status_code == 200
    token = resp.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_sites_crud_and_multisite_filtering(client):
    headers = _auth_headers(client)

    # Crear dos sitios
    s1 = client.post(
        "/api/v1/sites",
        json={"name": "Blog Principal", "domain": "https://blog.example.com", "webhook_url": "https://hook.example.com/1"},
        headers=headers,
    )
    assert s1.status_code == 201
    site1_id = s1.json()["site_id"]
    assert s1.json()["slug"] == "blog-principal"

    s2 = client.post(
        "/api/v1/sites",
        json={"name": "Portafolio Dev", "domain": "https://dev.example.com"},
        headers=headers,
    )
    assert s2.status_code == 201
    site2_id = s2.json()["site_id"]

    # Slug duplicado debe dar 409
    dup = client.post("/api/v1/sites", json={"name": "Blog Principal"}, headers=headers)
    assert dup.status_code == 409

    # Listar sitios
    listed = client.get("/api/v1/sites", headers=headers)
    assert listed.status_code == 200
    assert len(listed.json()) == 2

    # Crear posts: uno en site1, uno en site2, uno sin site_id (retrocompatible)
    p1 = client.post(
        "/api/v1/posts",
        json={
            "title": "Post Sitio Uno",
            "content_html": "<p>Contenido suficientemente largo para publicar en el CMS headless.</p>",
            "site_id": site1_id,
        },
        headers=headers,
    )
    assert p1.status_code == 201
    p1_id = p1.json()["post_id"]
    assert client.post(f"/api/v1/posts/{p1_id}/publish", headers=headers).status_code == 200

    p2 = client.post(
        "/api/v1/posts",
        json={
            "title": "Post Sitio Dos",
            "content_html": "<p>Contenido suficientemente largo para publicar en el sitio dos.</p>",
            "site_id": site2_id,
        },
        headers=headers,
    )
    assert p2.status_code == 201
    p2_id = p2.json()["post_id"]
    assert client.post(f"/api/v1/posts/{p2_id}/publish", headers=headers).status_code == 200

    p_global = client.post(
        "/api/v1/posts",
        json={"title": "Post Global", "content_html": "<p>Hola</p>"},
        headers=headers,
    )
    assert p_global.status_code == 201

    # Filtrar /posts por site_id
    posts_s1 = client.get(f"/api/v1/posts?site_id={site1_id}", headers=headers)
    assert posts_s1.status_code == 200
    assert [item["title"] for item in posts_s1.json()["items"]] == ["Post Sitio Uno"]

    # Filtrar /public/posts por site_id
    pub_s2 = client.get(f"/api/v1/public/posts?site_id={site2_id}")
    assert pub_s2.status_code == 200
    assert [item["title"] for item in pub_s2.json()["items"]] == ["Post Sitio Dos"]

    # Registrar vistas en p1 y verificar métricas aisladas por sitio
    assert client.post(f"/api/v1/public/posts/{p1.json()['slug']}/view").status_code == 204
    assert client.post(f"/api/v1/public/posts/{p1.json()['slug']}/view").status_code == 204
    assert client.post(f"/api/v1/public/posts/{p2.json()['slug']}/view").status_code == 204

    sum_s1 = client.get(f"/api/v1/metrics/summary?site_id={site1_id}", headers=headers)
    assert sum_s1.status_code == 200
    assert sum_s1.json()["totals"]["posts"] == 1
    assert sum_s1.json()["totals"]["views"] == 2

    views_s2 = client.get(f"/api/v1/metrics/views?site_id={site2_id}", headers=headers)
    assert views_s2.status_code == 200
    assert sum(pt["views"] for pt in views_s2.json()["series"]) == 1

    # Crear proyecto en site1 y filtrar /public/projects
    proj1 = client.post(
        "/api/v1/projects",
        json={"title": "Proyecto Uno", "description": "Descripción larga del proyecto uno", "site_id": site1_id},
        headers=headers,
    )
    assert proj1.status_code == 201
    assert client.post(f"/api/v1/projects/{proj1.json()['project_id']}/publish", headers=headers).status_code == 200

    pub_proj_s2 = client.get(f"/api/v1/public/projects?site_id={site2_id}")
    assert pub_proj_s2.status_code == 200
    assert pub_proj_s2.json() == []

    # Actualizar y eliminar sitio limpia site_id sin romper posts
    upd = client.put(f"/api/v1/sites/{site1_id}", json={"name": "Blog Editado"}, headers=headers)
    assert upd.status_code == 200
    assert upd.json()["name"] == "Blog Editado"

    dele = client.delete(f"/api/v1/sites/{site1_id}", headers=headers)
    assert dele.status_code == 204
    post_after = client.get(f"/api/v1/posts/{p1_id}", headers=headers)
    assert post_after.status_code == 200
    assert post_after.json()["site_id"] is None
