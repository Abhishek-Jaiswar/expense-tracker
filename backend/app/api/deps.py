"""Reusable FastAPI dependencies.

`Annotated[User, Depends(get_current_user)]` aliased as `CurrentUser` means any
route that declares `user: CurrentUser` is automatically protected: FastAPI
runs get_current_user first and returns 401 if it raises.
"""

from typing import Annotated

from fastapi import Depends, Request
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.errors import AuthenticationError
from app.core.security import decode_access_token
from app.db.session import get_db
from app.models import User

DbSession = Annotated[AsyncSession, Depends(get_db)]


def _extract_token(request: Request) -> str | None:
    # 1) httpOnly cookie: what the browser/frontend uses (JS can't read it, so XSS can't steal it).
    if token := request.cookies.get(settings.auth_cookie_name):
        return token
    # 2) "Authorization: Bearer <token>": for CLI tools, mobile apps, other services.
    auth = request.headers.get("Authorization", "")
    scheme, _, credentials = auth.partition(" ")
    if scheme.lower() == "bearer" and credentials:
        return credentials
    return None


async def get_current_user(request: Request, db: DbSession) -> User:
    token = _extract_token(request)
    user_id = decode_access_token(token) if token else None
    if user_id is None or not user_id.isdigit():
        raise AuthenticationError("Not authenticated")
    user = await db.get(User, int(user_id))
    if user is None or not user.is_active:
        raise AuthenticationError("Not authenticated")
    return user


CurrentUser = Annotated[User, Depends(get_current_user)]
