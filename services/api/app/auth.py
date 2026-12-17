import secrets

from fastapi import Header, HTTPException, status

from app.config import get_settings


def require_admin(authorization: str | None = Header(default=None)) -> None:
    """Bearer ADMIN_API_TOKEN. Token chưa cấu hình, thiếu hoặc sai đều trả 401."""
    token = get_settings().admin_api_token
    scheme, _, supplied = (authorization or "").partition(" ")
    if not token or scheme.lower() != "bearer" or not supplied:
        raise _unauthorized()
    if not secrets.compare_digest(supplied.encode(), token.encode()):
        raise _unauthorized()


def _unauthorized() -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Unauthorized",
        headers={"WWW-Authenticate": "Bearer"},
    )
