from typing import TYPE_CHECKING

from sqlalchemy import ForeignKey, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, TimestampMixin

if TYPE_CHECKING:
    from app.models.expense import Expense
    from app.models.user import User


class Category(TimestampMixin, Base):
    __tablename__ = "categories"
    # A user can't have two categories with the same name. Different users can.
    __table_args__ = (UniqueConstraint("user_id", "name", name="uq_categories_user_id_name"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    name: Mapped[str] = mapped_column(String(50))
    # Hex colour for charts/badges, e.g. "#22c55e".
    color: Mapped[str] = mapped_column(String(7), default="#64748b", server_default="#64748b")

    user: Mapped[User] = relationship(back_populates="categories")
    expenses: Mapped[list[Expense]] = relationship(back_populates="category")
