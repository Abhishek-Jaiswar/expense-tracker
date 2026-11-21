from pydantic import BaseModel, ConfigDict


class APIModel(BaseModel):
    """Base for all schemas.

    from_attributes=True lets a schema be built straight from an ORM object:
    `UserRead.model_validate(user_row)`.
    """

    model_config = ConfigDict(from_attributes=True)


class Page[T](APIModel):
    """Generic paginated response (PEP 695 generic syntax)."""

    items: list[T]
    total: int
    limit: int
    offset: int
