from typing import Annotated

from pydantic import StringConstraints

from app.schemas.common import APIModel

CategoryName = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=50)]
HexColor = Annotated[str, StringConstraints(pattern=r"^#[0-9a-fA-F]{6}$")]


class CategoryCreate(APIModel):
    name: CategoryName
    color: HexColor = "#64748b"


class CategoryUpdate(APIModel):
    name: CategoryName | None = None
    color: HexColor | None = None


class CategoryRead(APIModel):
    id: int
    name: str
    color: str
