"""ORM models (database tables).

Every model is imported here so that `Base.metadata` knows about all tables.
Alembic imports this package to autogenerate migrations, so a model missing
from this file would be invisible to migrations.
"""

from app.models.category import Category
from app.models.expense import Expense
from app.models.user import User

__all__ = ["Category", "Expense", "User"]
