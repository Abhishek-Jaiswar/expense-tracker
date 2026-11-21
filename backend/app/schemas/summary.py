from datetime import date
from decimal import Decimal

from app.schemas.common import APIModel


class CategoryTotal(APIModel):
    category_id: int | None
    name: str
    color: str
    total: Decimal
    count: int


class MonthTotal(APIModel):
    month: str  # "2026-11"
    total: Decimal


class Summary(APIModel):
    date_from: date
    date_to: date
    total: Decimal
    count: int
    by_category: list[CategoryTotal]
    by_month: list[MonthTotal]
