import bcrypt
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, Optional

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError, jwt
from sqlmodel import Session, select

from app.core.config import settings
from app.core.database import LoginAttempt

security = HTTPBearer(auto_error=False)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    try:
        return bcrypt.checkpw(plain_password.encode("utf-8"), hashed_password.encode("utf-8"))
    except ValueError:
        return False


def get_password_hash(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + (expires_delta or timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES))
    to_encode.update({"exp": expire, "type": "access"})
    return jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)


def decode_token(token: str) -> Dict[str, Any]:
    try:
        return jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token inválido o expirado",
            headers={"WWW-Authenticate": "Bearer"},
        )


async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> Dict[str, Any]:
    if not credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Credenciales de autenticación no proporcionadas",
            headers={"WWW-Authenticate": "Bearer"},
        )
    payload = decode_token(credentials.credentials)
    if payload.get("type") != "access":
        raise HTTPException(status_code=401, detail="Tipo de token inválido para esta operación")
    return payload


def count_recent_failed(session: Session, email: str) -> int:
    cutoff = (datetime.now(timezone.utc) - timedelta(minutes=settings.LOGIN_LOCKOUT_MINUTES)).isoformat()
    statement = select(LoginAttempt).where(
        LoginAttempt.email == email,
        LoginAttempt.success == False,  # noqa: E712
        LoginAttempt.attempted_at >= cutoff,
    )
    return len(session.exec(statement).all())


def record_login_attempt(session: Session, email: str, success: bool) -> None:
    session.add(LoginAttempt(email=email, success=success))

    cutoff = (datetime.now(timezone.utc) - timedelta(days=1)).isoformat()
    stale = session.exec(select(LoginAttempt).where(LoginAttempt.attempted_at < cutoff)).all()
    for attempt in stale:
        session.delete(attempt)

    session.commit()


def apply_owner_filter(stmt: Any, model_cls: Any, current_user: Dict[str, Any]) -> Any:
    user_id = current_user.get("sub")
    if current_user.get("role") == "ADMIN":
        return stmt.where((model_cls.owner_id == user_id) | (model_cls.owner_id.is_(None)))
    return stmt.where(model_cls.owner_id == user_id)


def assert_owner(
    record: Any,
    current_user: Dict[str, Any],
    not_found_detail: str = "Recurso no encontrado.",
) -> None:
    if not record:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=not_found_detail)
    owner_id = getattr(record, "owner_id", None)
    if owner_id is None and current_user.get("role") == "ADMIN":
        return
    if owner_id != current_user.get("sub"):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=not_found_detail)
