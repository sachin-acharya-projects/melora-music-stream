from typing import Any, TypeVar

from pydantic import BaseModel

T = TypeVar("T")


class PaginatedResponse(BaseModel):
    """Generic paginated response wrapper.

    Used for endpoints that return offset-based paginated results.
    The actual fastapi-pagination ``Page[T]`` is used at the endpoint level;
    this schema exists for documentation and client-side type generation.
    """

    items: list[Any]
    total: int
    page: int
    page_size: int


class CursorPaginatedResponse(BaseModel):
    """Generic cursor-based paginated response wrapper.

    Used for endpoints that return cursor-based paginated results
    (e.g. history, notifications).
    """

    items: list[Any]
    next_page: str | None = None
    previous_page: str | None = None
