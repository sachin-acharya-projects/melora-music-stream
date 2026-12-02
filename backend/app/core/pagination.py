from fastapi import Query
from fastapi_pagination import Page, Params
from fastapi_pagination.cursor import CursorPage, CursorParams


class PaginationParams(Params):
    """Offset-based pagination: page=1&size=20."""

    page: int = Query(1, ge=1, description="Page number")
    size: int = Query(20, ge=1, le=100, description="Page size")


class CursorPaginationParams(CursorParams):
    """Cursor-based pagination for append-only time-ordered streams."""

    size: int = Query(20, ge=1, le=100, description="Page size")


__all__ = ["CursorPage", "CursorPaginationParams", "Page", "PaginationParams"]
