from fastapi import APIRouter, status

from app.api.deps import CurrentUser, DbSession
from app.models import Category
from app.schemas.category import CategoryCreate, CategoryRead, CategoryUpdate
from app.services import categories as category_service

router = APIRouter(prefix="/categories", tags=["categories"])


@router.get("", response_model=list[CategoryRead])
async def list_categories(user: CurrentUser, db: DbSession) -> list[Category]:
    return await category_service.list_for_user(db, user)


@router.post("", response_model=CategoryRead, status_code=status.HTTP_201_CREATED)
async def create_category(data: CategoryCreate, user: CurrentUser, db: DbSession) -> Category:
    return await category_service.create(db, user, data)


@router.patch("/{category_id}", response_model=CategoryRead)
async def update_category(
    category_id: int, data: CategoryUpdate, user: CurrentUser, db: DbSession
) -> Category:
    return await category_service.update(db, user, category_id, data)


@router.delete("/{category_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_category(category_id: int, user: CurrentUser, db: DbSession) -> None:
    await category_service.delete(db, user, category_id)
