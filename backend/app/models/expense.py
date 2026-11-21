from datetime import date
from decimal import Decimal
from typing import TYPE_CHECKING

from sqlalchemy import CheckConstraint, Date, ForeignKey, Index, Numeric, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, TimestampMixin

if TYPE_CHECKING:
    from app.models.category import Category
    from app.models.user import User


class Expense(TimestampMixin, Base):
    __tablename__ = "expenses"
    __table_args__ = (
        # Defence in depth: the API validates amount > 0, and so does the DB.
        CheckConstraint("amount > 0", name="amount_positive"),
        # The most common query is "this user's expenses, newest first", so a
        # composite index on (user_id, spent_on) serves it directly.
        Index("ix_expenses_user_id_spent_on", "user_id", "spent_on"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    # SET NULL: deleting a category keeps its expenses, now uncategorised.
    category_id: Mapped[int | None] = mapped_column(
        ForeignKey("categories.id", ondelete="SET NULL"), index=True
    )
    # MONEY RULE: never use float for money (0.1 + 0.2 != 0.3). NUMERIC(12, 2)
    # is exact decimal arithmetic in Postgres; Python sees it as Decimal.
    amount: Mapped[Decimal] = mapped_column(Numeric(12, 2))
    description: Mapped[str] = mapped_column(String(255))
    # The calendar day the money was spent (a date, not a timestamp).
    spent_on: Mapped[date] = mapped_column(Date)
    notes: Mapped[str | None] = mapped_column(String(1000))

    user: Mapped[User] = relationship(back_populates="expenses")
    category: Mapped[Category | None] = relationship(back_populates="expenses", lazy="joined")
