from datetime import date, datetime
from decimal import Decimal
from typing import Annotated

from pydantic import Field, StringConstraints

from app.schemas.category import CategoryRead
from app.schemas.common import APIModel

# gt=0: strictly positive. max_digits/decimal_places mirror NUMERIC(12, 2) in the DB.
Amount = Annotated[Decimal, Field(gt=0, max_digits=12, decimal_places=2)]
Description = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=255)]
Notes = Annotated[str, StringConstraints(strip_whitespace=True, max_length=1000)]


class ExpenseCreate(APIModel):
    amount: Amount
    description: Description
    spent_on: date
    category_id: int | None = None
    notes: Notes | None = None


class ExpenseUpdate(APIModel):
    amount: Amount | None = None
    description: Description | None = None
    spent_on: date | None = None
    category_id: int | None = None
    notes: Notes | None = None


class ExpenseRead(APIModel):
    id: int
    # Decimal is serialised to JSON as a *string* ("12.50") by Pydantic, which
    # preserves exactness; the frontend formats it for display.
    amount: Decimal
    description: str
    spent_on: date
    notes: str | None
    category: CategoryRead | None
    created_at: datetime
