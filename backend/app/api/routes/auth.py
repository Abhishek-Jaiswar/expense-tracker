from fastapi import APIRouter, Response, status

from app.api.deps import CurrentUser, DbSession
from app.core.config import settings
from app.core.security import create_access_token
from app.models import User
from app.schemas.user import UserCreate, UserLogin, UserRead, UserUpdate
from app.services import users as user_service

router = APIRouter(prefix="/auth", tags=["auth"])


def _set_auth_cookie(response: Response, user: User) -> None:
    response.set_cookie(
        key=settings.auth_cookie_name,
        value=create_access_token(str(user.id)),
        max_age=settings.access_token_expire_minutes * 60,
        httponly=True,  # invisible to JavaScript -> immune to token theft via XSS
        secure=settings.cookie_secure,  # HTTPS-only in production
        samesite="lax",  # not sent on cross-site POSTs -> blocks CSRF
        path="/",
    )


@router.post("/register", response_model=UserRead, status_code=status.HTTP_201_CREATED)
async def register(data: UserCreate, db: DbSession, response: Response) -> User:
    user = await user_service.register(db, data)
    _set_auth_cookie(response, user)  # log the user in straight after sign-up
    return user


@router.post("/login", response_model=UserRead)
async def login(data: UserLogin, db: DbSession, response: Response) -> User:
    user = await user_service.authenticate(db, data.email, data.password)
    _set_auth_cookie(response, user)
    return user


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
async def logout(response: Response) -> None:
    response.delete_cookie(settings.auth_cookie_name, path="/")


@router.get("/me", response_model=UserRead)
async def me(user: CurrentUser) -> User:
    return user


@router.patch("/me", response_model=UserRead)
async def update_me(data: UserUpdate, user: CurrentUser, db: DbSession) -> User:
    return await user_service.update(db, user, data)
