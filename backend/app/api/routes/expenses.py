from datetime import date
from typing import Annotated

from fastapi import APIRouter, Query, status

from app.api.deps import CurrentUser, DbSession
from app.core.errors import AppError
from app.models import Expense
from app.schemas.common import Page
from app.schemas.expense import ExpenseCreate, ExpenseRead, ExpenseUpdate
from app.schemas.summary import Summary
from app.services import expenses as expense_service
from app.services.expenses import ExpenseFilters

router = APIRouter(prefix="/expenses", tags=["expenses"])


@router.get("", response_model=Page[ExpenseRead])
async def list_expenses(
    user: CurrentUser,
    db: DbSession,
    date_from: date | None = None,
    date_to: date | None = None,
    category_id: int | None = None,
    search: Annotated[str | None, Query(max_length=100)] = None,
    # Pagination is mandatory for list endpoints: never return unbounded rows.
    limit: Annotated[int, Query(ge=1, le=100)] = 20,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> Page[ExpenseRead]:
    filters = ExpenseFilters(date_from, date_to, category_id, search)
    items, total = await expense_service.list_for_user(db, user, filters, limit, offset)
    return Page[ExpenseRead](
        items=[ExpenseRead.model_validate(e) for e in items],
        total=total,
        limit=limit,
        offset=offset,
    )


# NOTE: declared before "/{expense_id}" so "summary" isn't parsed as an id.
@router.get("/summary", response_model=Summary)
async def expense_summary(
    user: CurrentUser, db: DbSession, date_from: date, date_to: date
) -> Summary:
    if date_from > date_to:
        raise AppError("date_from must be on or before date_to")
    return await expense_service.summary(db, user, date_from, date_to)


@router.post("", response_model=ExpenseRead, status_code=status.HTTP_201_CREATED)
async def create_expense(data: ExpenseCreate, user: CurrentUser, db: DbSession) -> Expense:
    return await expense_service.create(db, user, data)


@router.get("/{expense_id}", response_model=ExpenseRead)
async def get_expense(expense_id: int, user: CurrentUser, db: DbSession) -> Expense:
    return await expense_service.get_for_user(db, user, expense_id)


@router.patch("/{expense_id}", response_model=ExpenseRead)
async def update_expense(
    expense_id: int, data: ExpenseUpdate, user: CurrentUser, db: DbSession
) -> Expense:
    return await expense_service.update(db, user, expense_id, data)


@router.delete("/{expense_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_expense(expense_id: int, user: CurrentUser, db: DbSession) -> None:
    await expense_service.delete(db, user, expense_id)
