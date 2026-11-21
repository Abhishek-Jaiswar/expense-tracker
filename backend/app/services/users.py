from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import AuthenticationError, ConflictError
from app.core.logging import get_logger
from app.core.security import DUMMY_HASH, hash_password, verify_password
from app.models import Category, User
from app.schemas.user import UserCreate, UserUpdate

log = get_logger(__name__)

# Seeded for every new user so the app is useful immediately.
DEFAULT_CATEGORIES: list[tuple[str, str]] = [
    ("Food & Dining", "#f97316"),
    ("Transport", "#3b82f6"),
    ("Housing", "#8b5cf6"),
    ("Utilities", "#06b6d4"),
    ("Shopping", "#ec4899"),
    ("Health", "#22c55e"),
    ("Entertainment", "#eab308"),
    ("Other", "#64748b"),
]


async def get_by_email(db: AsyncSession, email: str) -> User | None:
    result = await db.execute(select(User).where(User.email == email.lower()))
    return result.scalar_one_or_none()


async def register(db: AsyncSession, data: UserCreate) -> User:
    if await get_by_email(db, data.email):
        raise ConflictError("An account with this email already exists")

    user = User(
        email=data.email.lower(),
        full_name=data.full_name,
        hashed_password=hash_password(data.password),
        currency=data.currency,
    )
    user.categories = [Category(name=n, color=c) for n, c in DEFAULT_CATEGORIES]
    db.add(user)
    await db.commit()  # user + categories are written in ONE transaction
    await db.refresh(user)
    log.info("user_registered", user_id=user.id)
    return user


async def authenticate(db: AsyncSession, email: str, password: str) -> User:
    user = await get_by_email(db, email)
    if user is None:
        verify_password(password, DUMMY_HASH)  # same work as a real check -> no timing leak
        raise AuthenticationError("Incorrect email or password")

    valid, new_hash = verify_password(password, user.hashed_password)
    if not valid or not user.is_active:
        raise AuthenticationError("Incorrect email or password")
    if new_hash:  # hashing parameters were upgraded since this password was set
        user.hashed_password = new_hash
        await db.commit()
    return user


async def update(db: AsyncSession, user: User, data: UserUpdate) -> User:
    for field, value in data.model_dump(exclude_unset=True, exclude_none=True).items():
        setattr(user, field, value)
    await db.commit()
    await db.refresh(user)
    return user
