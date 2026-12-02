"""In-process TTL LRU cache (the fast tier in front of Redis)."""

from __future__ import annotations

import threading
import time
from collections import OrderedDict
from typing import Any

MAX_MEMORY_ENTRIES = 1000


class TTLMemoryCache:
    """A small thread-safe LRU cache with optional per-entry TTLs."""

    def __init__(self, max_entries: int = MAX_MEMORY_ENTRIES) -> None:
        self._data: OrderedDict[str, tuple[float | None, Any]] = OrderedDict()
        self._max_entries = max_entries
        self._lock = threading.Lock()

    def get(self, key: str) -> Any:  # noqa: ANN401 - caches arbitrary JSON values
        with self._lock:
            item = self._data.get(key)
            if item is None:
                return None
            expires_at, value = item
            if expires_at is not None and expires_at < time.monotonic():
                self._data.pop(key, None)
                return None
            self._data.move_to_end(key)
            return value

    def set(
        self,
        key: str,
        value: Any,  # noqa: ANN401
        ttl: int | None = None,
    ) -> None:
        expires_at = time.monotonic() + ttl if ttl is not None else None
        with self._lock:
            self._data[key] = (expires_at, value)
            self._data.move_to_end(key)
            if len(self._data) > self._max_entries:
                self._data.popitem(last=False)

    def pop(self, key: str) -> Any:  # noqa: ANN401
        """Remove and return ``key`` (None when absent or expired)."""
        with self._lock:
            item = self._data.pop(key, None)
        if item is None:
            return None
        expires_at, value = item
        if expires_at is not None and expires_at < time.monotonic():
            return None
        return value

    def delete(self, key: str) -> None:
        with self._lock:
            self._data.pop(key, None)

    def clear(self) -> None:
        with self._lock:
            self._data.clear()


memory_cache = TTLMemoryCache()
