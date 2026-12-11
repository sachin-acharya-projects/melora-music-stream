"""In-process fixed-window rate limiter.

Correct for a single API process. A multi-process deployment would need the
counters moved into Redis.
"""

from __future__ import annotations

import threading
import time


class MemoryRateLimiter:
    """Fixed-window per-key rate limiter kept in-process.

    ``allow`` bumps the counter for ``key`` and returns whether the request is
    still inside ``limit`` for the rolling ``window``. ``mark`` stamps a key so
    that ``blocked`` reports True for the next ``ttl`` seconds (used for the
    per-target invalidation cooldown).
    """

    def __init__(self) -> None:
        self._entries: dict[str, tuple[float, int]] = {}
        self._lock = threading.Lock()

    def allow(self, key: str, limit: int, window: float) -> bool:
        now = time.monotonic()
        with self._lock:
            entry = self._entries.get(key)
            if entry is None or now - entry[0] >= window:
                self._entries[key] = (now, 1)
                return True
            count = entry[1] + 1
            self._entries[key] = (entry[0], count)
            return count <= limit

    def mark(self, key: str) -> None:
        with self._lock:
            self._entries[key] = (time.monotonic(), 1)

    def blocked(self, key: str, ttl: float) -> bool:
        now = time.monotonic()
        with self._lock:
            entry = self._entries.get(key)
        return entry is not None and now - entry[0] < ttl

    def clear(self) -> None:
        with self._lock:
            self._entries.clear()


rate_limiter = MemoryRateLimiter()
