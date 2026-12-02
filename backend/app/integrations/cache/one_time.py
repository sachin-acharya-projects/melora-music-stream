"""Single-use, short-lived values (e.g. OAuth login codes).

Stored in Redis when it is reachable (shared across processes, atomic
GETDEL); otherwise kept in process memory. A value is written to exactly one
tier so consuming it can never succeed twice.
"""

from __future__ import annotations

from typing import Any

from app.integrations.cache.memory import TTLMemoryCache
from app.integrations.cache.redis import get_redis

_memory = TTLMemoryCache(max_entries=10_000)


def put(key: str, value: Any, ttl_seconds: int) -> None:  # noqa: ANN401
    if not get_redis().set(key, value, ttl_seconds):
        _memory.set(key, value, ttl_seconds)


def take(key: str) -> Any | None:  # noqa: ANN401
    value = get_redis().pop(key)
    if value is None:
        value = _memory.pop(key)
    return value


def clear() -> None:
    _memory.clear()
