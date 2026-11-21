from datetime import datetime
from typing import Annotated

from pydantic import EmailStr, Field, StringConstraints

from app.schemas.common import APIModel

# Annotated types = reusable validation rules.
Password = Annotated[str, Field(min_length=8, max_length=128)]
FullName = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)]
Currency = Annotated[str, StringConstraints(pattern=r"^[A-Z]{3}$")]


class UserCreate(APIModel):
    email: EmailStr
    full_name: FullName
    password: Password
    currency: Currency = "USD"


class UserLogin(APIModel):
    email: EmailStr
    password: str


class UserUpdate(APIModel):
    full_name: FullName | None = None
    currency: Currency | None = None


class UserRead(APIModel):
    id: int
    email: EmailStr
    full_name: str
    currency: str
    created_at: datetime
