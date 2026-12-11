"""In-memory stand-in for ``redis.Redis`` used by the test suite.

Tests must never touch the Redis instance configured via ``REDIS_URL``: the
suite flushes the cache between tests, which would wipe a developer's (or any
shared) Redis. This fake implements the small subset of the redis-py API that
``app.integrations.cache.redis.RedisClient`` relies on. TTLs are accepted but not enforced.
"""

from __future__ import annotations

from fnmatch import fnmatchcase
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from collections.abc import Iterator, Mapping


class FakeRedis:
    def __init__(self) -> None:
        self._data: dict[str, str] = {}
        self._hashes: dict[str, dict[str, str]] = {}

    def flushall(self) -> None:
        self._data.clear()
        self._hashes.clear()

    def get(self, key: str) -> str | None:
        return self._data.get(key)

    def set(self, key: str, value: str) -> bool:
        self._data[key] = value
        return True

    def setex(self, key: str, _ttl: int, value: str) -> bool:
        return self.set(key, value)

    def getdel(self, key: str) -> str | None:
        return self._data.pop(key, None)

    def delete(self, *keys: str) -> int:
        deleted = 0
        for key in keys:
            if self._data.pop(key, None) is not None:
                deleted += 1
            if self._hashes.pop(key, None) is not None:
                deleted += 1
        return deleted

    def exists(self, key: str) -> int:
        return int(key in self._data or key in self._hashes)

    def scan_iter(self, match: str = "*") -> Iterator[str]:
        keys = [*self._data, *self._hashes]
        return iter([k for k in keys if fnmatchcase(k, match)])

    def incr(self, key: str) -> int:
        value = int(self._data.get(key, "0")) + 1
        self._data[key] = str(value)
        return value

    def hset(self, key: str, mapping: Mapping[str, str]) -> int:
        self._hashes.setdefault(key, {}).update(mapping)
        return len(mapping)

    def expire(self, _key: str, _ttl: int) -> bool:
        return True

    def hgetall(self, key: str) -> dict[str, str]:
        return dict(self._hashes.get(key, {}))

    def close(self) -> None:
        return None
