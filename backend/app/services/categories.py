from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import ConflictError, NotFoundError
from app.models import Category, User
from app.schemas.category import CategoryCreate, CategoryUpdate


async def list_for_user(db: AsyncSession, user: User) -> list[Category]:
    result = await db.execute(
        select(Category).where(Category.user_id == user.id).order_by(Category.name)
    )
    return list(result.scalars().all())


async def get_for_user(db: AsyncSession, user: User, category_id: int) -> Category:
    # Always filter by user_id. Otherwise user A could read user B's data by
    # guessing ids (an "IDOR" vulnerability, a classic OWASP Top-10 bug).
    result = await db.execute(
        select(Category).where(Category.id == category_id, Category.user_id == user.id)
    )
    category = result.scalar_one_or_none()
    if category is None:
        raise NotFoundError("Category not found")
    return category


async def create(db: AsyncSession, user: User, data: CategoryCreate) -> Category:
    category = Category(user_id=user.id, **data.model_dump())
    db.add(category)
    await _commit_unique(db)
    await db.refresh(category)
    return category


async def update(db: AsyncSession, user: User, category_id: int, data: CategoryUpdate) -> Category:
    category = await get_for_user(db, user, category_id)
    for field, value in data.model_dump(exclude_unset=True, exclude_none=True).items():
        setattr(category, field, value)
    await _commit_unique(db)
    await db.refresh(category)
    return category


async def delete(db: AsyncSession, user: User, category_id: int) -> None:
    category = await get_for_user(db, user, category_id)
    # Its expenses keep existing with category_id = NULL (FK ON DELETE SET NULL).
    await db.delete(category)
    await db.commit()


async def _commit_unique(db: AsyncSession) -> None:
    """Let the DB's unique constraint be the source of truth (no race between check & insert)."""
    try:
        await db.commit()
    except IntegrityError as exc:
        await db.rollback()
        raise ConflictError("A category with this name already exists") from exc
