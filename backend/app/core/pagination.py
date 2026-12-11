"""Offset pagination helpers shared by list endpoints."""

from __future__ import annotations

from pydantic import BaseModel


class Page[T](BaseModel):
    """``{"total": n, "items": [...]}``, the list envelope used across the API."""

    total: int
    items: list[T]


def page_offset(page: int, page_size: int) -> int:
    """Zero-based row offset of a 1-based ``page``."""
    return max(page - 1, 0) * page_size


def slice_page[T](items: list[T], page: int, page_size: int) -> list[T]:
    """In-memory page of an already materialized list."""
    start = page_offset(page, page_size)
    return items[start : start + page_size]
