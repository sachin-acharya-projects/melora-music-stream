"""Two-tier cache: in-process TTL LRU in front of Redis.

When Redis is unavailable every read falls back to the loader and every write
is skipped, so the app keeps working.
"""

from __future__ import annotations

import logging
from typing import TYPE_CHECKING

from app.integrations.cache.memory import memory_cache
from app.integrations.cache.redis import get_redis

if TYPE_CHECKING:
    from collections.abc import Callable

logger = logging.getLogger(__name__)


def cache_get_or_set[T](
    key: str,
    ttl: int | None,
    loader: Callable[[], T],
    *,
    cache_falsy: bool = False,
) -> tuple[T, bool]:
    """Return ``(value, served_from_cache)``.

    Reads the in-memory tier first, then Redis, then runs ``loader`` and stores
    the result in both tiers. Falsy results (e.g. an empty search) are only
    stored when ``cache_falsy`` is set, so a query that currently has no
    results can pick up newly uploaded songs later.
    """
    cached = memory_cache.get(key)
    if cached is not None:
        logger.debug("[cache] hit (memory) for %s", key)
        return cached, True

    cached = get_redis().get(key)
    if cached is not None:
        logger.debug("[cache] hit (redis) for %s", key)
        memory_cache.set(key, cached, ttl)
        return cached, True

    logger.debug("[cache] miss for %s", key)
    value = loader()
    if value is not None and (cache_falsy or value):
        memory_cache.set(key, value, ttl)
        get_redis().set(key, value, ttl)
    return value, False


def invalidate_cache(key: str) -> None:
    """Evict ``key`` from both cache tiers."""
    memory_cache.delete(key)
    get_redis().delete(key)
