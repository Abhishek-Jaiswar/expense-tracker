from dataclasses import dataclass
from datetime import date
from decimal import Decimal

from sqlalchemy import Select, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import NotFoundError
from app.models import Category, Expense, User
from app.schemas.expense import ExpenseCreate, ExpenseUpdate
from app.schemas.summary import CategoryTotal, MonthTotal, Summary
from app.services import categories as category_service


@dataclass(frozen=True, slots=True)
class ExpenseFilters:
    date_from: date | None = None
    date_to: date | None = None
    category_id: int | None = None
    search: str | None = None


def _filtered(user: User, f: ExpenseFilters) -> Select[Expense]:
    stmt = select(Expense).where(Expense.user_id == user.id)
    if f.date_from:
        stmt = stmt.where(Expense.spent_on >= f.date_from)
    if f.date_to:
        stmt = stmt.where(Expense.spent_on <= f.date_to)
    if f.category_id is not None:
        stmt = stmt.where(Expense.category_id == f.category_id)
    if f.search:
        # Case-insensitive "contains". It is sent as a bound parameter (no SQL injection),
        # and autoescape makes a literal "%" or "_" in the search text match literally.
        stmt = stmt.where(Expense.description.icontains(f.search, autoescape=True))
    return stmt


async def list_for_user(
    db: AsyncSession, user: User, f: ExpenseFilters, limit: int, offset: int
) -> tuple[list[Expense], int]:
    base = _filtered(user, f)
    total = await db.scalar(select(func.count()).select_from(base.subquery()))
    rows = await db.execute(
        base.order_by(Expense.spent_on.desc(), Expense.id.desc()).limit(limit).offset(offset)
    )
    return list(rows.scalars().all()), total or 0


async def get_for_user(db: AsyncSession, user: User, expense_id: int) -> Expense:
    # populate_existing: refresh the object even if it is already in the session's
    # identity map, so relationships (category) are always loaded. Async SQLAlchemy
    # cannot lazy-load on attribute access, so we must load eagerly.
    result = await db.execute(
        select(Expense)
        .where(Expense.id == expense_id, Expense.user_id == user.id)
        .execution_options(populate_existing=True)
    )
    expense = result.scalar_one_or_none()
    if expense is None:
        raise NotFoundError("Expense not found")
    return expense


async def create(db: AsyncSession, user: User, data: ExpenseCreate) -> Expense:
    if data.category_id is not None:
        await category_service.get_for_user(db, user, data.category_id)  # ownership check
    expense = Expense(user_id=user.id, **data.model_dump())
    db.add(expense)
    await db.commit()
    return await get_for_user(db, user, expense.id)  # reload with category joined


async def update(db: AsyncSession, user: User, expense_id: int, data: ExpenseUpdate) -> Expense:
    expense = await get_for_user(db, user, expense_id)
    # exclude_unset: fields absent from the PATCH body are left alone, while an
    # explicit `"category_id": null` clears the category.
    changes = data.model_dump(exclude_unset=True)
    if changes.get("category_id") is not None:
        await category_service.get_for_user(db, user, changes["category_id"])
    for field, value in changes.items():
        if value is None and field not in {"category_id", "notes"}:
            continue  # required columns can't be nulled
        setattr(expense, field, value)
    await db.commit()
    return await get_for_user(db, user, expense_id)  # reload so `category` reflects the change


async def delete(db: AsyncSession, user: User, expense_id: int) -> None:
    expense = await get_for_user(db, user, expense_id)
    await db.delete(expense)
    await db.commit()


async def summary(db: AsyncSession, user: User, date_from: date, date_to: date) -> Summary:
    """Aggregate in SQL (GROUP BY), not Python. The database is built for this
    and we avoid loading thousands of rows into memory."""
    where = (
        Expense.user_id == user.id,
        Expense.spent_on >= date_from,
        Expense.spent_on <= date_to,
    )

    totals = (
        await db.execute(
            select(func.coalesce(func.sum(Expense.amount), 0), func.count(Expense.id)).where(*where)
        )
    ).one()

    by_cat_rows = await db.execute(
        select(
            Expense.category_id,
            func.coalesce(Category.name, "Uncategorised"),
            func.coalesce(Category.color, "#94a3b8"),
            func.sum(Expense.amount),
            func.count(Expense.id),
        )
        .outerjoin(Category, Category.id == Expense.category_id)
        .where(*where)
        .group_by(Expense.category_id, Category.name, Category.color)
        .order_by(func.sum(Expense.amount).desc())
    )

    month = func.to_char(func.date_trunc("month", Expense.spent_on), "YYYY-MM")
    by_month_rows = await db.execute(
        select(month, func.sum(Expense.amount)).where(*where).group_by(month).order_by(month)
    )

    return Summary(
        date_from=date_from,
        date_to=date_to,
        total=Decimal(totals[0]),
        count=totals[1],
        by_category=[
            CategoryTotal(category_id=cid, name=name, color=color, total=total, count=count)
            for cid, name, color, total, count in by_cat_rows.all()
        ],
        by_month=[MonthTotal(month=m, total=t) for m, t in by_month_rows.all()],
    )
