"""Bounded thread pool for artist provider fan-out (YTMusic / yt-dlp lookups).

Only leaf tasks (single provider calls that never submit further work) run
here, so nested callers cannot deadlock the pool.
"""

from __future__ import annotations

from concurrent.futures import ThreadPoolExecutor
from typing import TYPE_CHECKING

from app.core.config import settings

if TYPE_CHECKING:
    from collections.abc import Callable, Iterable

ARTIST_FETCH_POOL = ThreadPoolExecutor(
    max_workers=settings.ARTIST_IMPORT_MAX_WORKERS,
    thread_name_prefix="artist-fetch",
)


def fan_out[T, R](fn: Callable[[T], R], items: Iterable[T]) -> list[R]:
    """``fn`` over ``items`` on the shared pool, results in input order."""
    return list(ARTIST_FETCH_POOL.map(fn, items))
