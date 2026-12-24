"""Failure-tolerant Redis client used as the shared cache tier.

Every operation degrades to a miss/no-op when Redis is unreachable. A simple
circuit breaker stops hammering a dead server: after
``FAILURE_THRESHOLD`` consecutive connection/timeouts the client skips Redis
entirely for ``COOLDOWN_SECONDS`` before trying again.

Keys: every key passed in is stored as ``settings.REDIS_KEY_PREFIX + key``, and
``scan`` returns keys with the prefix stripped again, so callers never see it.
This lets melora share a Redis server whose ACL limits it to ``melora:*``.
"""

from __future__ import annotations

import json
import logging
import threading
import time
from typing import Any

import redis

from app.core.config import settings

logger = logging.getLogger(__name__)

# Errors that mean "Redis is unavailable", as opposed to a bad value.
_UNAVAILABLE = (redis.ConnectionError, redis.TimeoutError)


class CircuitBreaker:
    """Opens after ``threshold`` consecutive failures for ``cooldown`` seconds."""

    def __init__(self, threshold: int, cooldown: float) -> None:
        self._threshold = threshold
        self._cooldown = cooldown
        self._failures = 0
        self._opened_at: float | None = None
        self._lock = threading.Lock()

    @property
    def is_open(self) -> bool:
        with self._lock:
            if self._opened_at is None:
                return False
            if time.monotonic() - self._opened_at >= self._cooldown:
                # Half-open: let the next call probe the server.
                self._opened_at = None
                self._failures = self._threshold - 1
                return False
            return True

    def record_success(self) -> None:
        with self._lock:
            self._failures = 0
            self._opened_at = None

    def record_failure(self) -> None:
        with self._lock:
            self._failures += 1
            if self._failures >= self._threshold and self._opened_at is None:
                self._opened_at = time.monotonic()
                logger.warning(
                    "Redis unavailable; skipping cache for %ss", self._cooldown
                )


class RedisClient:
    """Redis client with singleton pattern and cache operations."""

    FAILURE_THRESHOLD = 3
    COOLDOWN_SECONDS = 30.0

    _instance: RedisClient | None = None
    _client: redis.Redis | None = None

    def __new__(cls) -> RedisClient:
        if cls._instance is None:
            cls._instance = super().__new__(cls)
            cls._instance.breaker = CircuitBreaker(
                cls.FAILURE_THRESHOLD, cls.COOLDOWN_SECONDS
            )
        return cls._instance

    breaker: CircuitBreaker

    @classmethod
    def get_instance(cls) -> RedisClient:
        """Get the singleton RedisClient instance."""
        return cls()

    def connect(self) -> redis.Redis:
        """Get or create the underlying Redis connection."""
        if self._client is None:
            self._client = redis.from_url(  # type: ignore[no-untyped-call]
                settings.REDIS_URL,
                decode_responses=True,
                socket_connect_timeout=2,
                socket_timeout=2,
            )
        return self._client

    def close(self) -> None:
        """Close the Redis connection."""
        if self._client is not None:
            self._client.close()
            self._client = None

    @property
    def client(self) -> redis.Redis:
        """Get the underlying Redis client, connecting if needed."""
        return self.connect()

    @property
    def available(self) -> bool:
        return not self.breaker.is_open

    @staticmethod
    def _k(key: str) -> str:
        """The stored key: ``key`` with the configured prefix."""
        return settings.REDIS_KEY_PREFIX + key

    def _failed(self, operation: str) -> None:
        logger.debug("Redis %s failed", operation, exc_info=True)
        self.breaker.record_failure()

    def get(self, key: str) -> Any | None:  # noqa: ANN401 - arbitrary JSON
        """Get a cached JSON value by key (None on miss or any failure)."""
        if not self.available:
            return None
        try:
            value: str | None = self.client.get(self._k(key))  # type: ignore[assignment]
        except _UNAVAILABLE:
            self._failed("get")
            return None
        self.breaker.record_success()
        if value is None:
            return None
        try:
            return json.loads(value)
        except json.JSONDecodeError:
            logger.warning("Dropping undecodable cache entry %s", key)
            self.delete(key)
            return None

    def set(self, key: str, value: Any, ttl: int | None = None) -> bool:  # noqa: ANN401
        """Set a cached value with optional TTL in seconds."""
        if not self.available:
            return False
        try:
            serialized = json.dumps(value)
        except TypeError:
            logger.warning("Value for %s is not JSON serializable", key)
            return False
        try:
            if ttl:
                self.client.setex(self._k(key), ttl, serialized)
            else:
                self.client.set(self._k(key), serialized)
        except _UNAVAILABLE:
            self._failed("set")
            return False
        self.breaker.record_success()
        return True

    def delete(self, key: str) -> bool:
        """Delete a cached key."""
        if not self.available:
            return False
        try:
            self.client.delete(self._k(key))
        except _UNAVAILABLE:
            self._failed("delete")
            return False
        self.breaker.record_success()
        return True

    def pop(self, key: str) -> Any | None:  # noqa: ANN401 - arbitrary JSON
        """Atomically read and delete a JSON value (GETDEL)."""
        if not self.available:
            return None
        try:
            value: str | None = self.client.getdel(self._k(key))  # type: ignore[assignment]
        except _UNAVAILABLE:
            self._failed("pop")
            return None
        self.breaker.record_success()
        if value is None:
            return None
        try:
            return json.loads(value)
        except json.JSONDecodeError:
            return None

    def exists(self, key: str) -> bool:
        """Check if a key exists."""
        if not self.available:
            return False
        try:
            found = bool(self.client.exists(self._k(key)))
        except _UNAVAILABLE:
            self._failed("exists")
            return False
        self.breaker.record_success()
        return found

    def scan(self, pattern: str, *, limit: int) -> list[str]:
        """Up to ``limit`` keys matching ``pattern`` (SCAN, never KEYS), prefix stripped."""
        if not self.available:
            return []
        prefix = settings.REDIS_KEY_PREFIX
        keys: list[str] = []
        try:
            for key in self.client.scan_iter(match=prefix + pattern):
                keys.append(str(key).removeprefix(prefix))
                if len(keys) >= limit:
                    break
        except _UNAVAILABLE:
            self._failed("scan")
            return []
        self.breaker.record_success()
        return keys

    def invalidate_pattern(self, pattern: str) -> int:
        """Delete all keys matching a pattern. Returns count of deleted keys."""
        if not self.available:
            return 0
        try:
            keys = list(self.client.scan_iter(match=self._k(pattern)))
            deleted = int(self.client.delete(*keys)) if keys else 0  # type: ignore[arg-type]
        except _UNAVAILABLE:
            self._failed("invalidate_pattern")
            return 0
        self.breaker.record_success()
        return deleted

    def incr(self, key: str) -> int:
        """Increment a counter (0 when Redis is unavailable)."""
        if not self.available:
            return 0
        try:
            result = int(self.client.incr(self._k(key)))  # type: ignore[arg-type]
        except _UNAVAILABLE:
            self._failed("incr")
            return 0
        self.breaker.record_success()
        return result

    def set_hash(
        self, key: str, mapping: dict[str, Any], ttl: int | None = None
    ) -> bool:
        """Set a hash with optional TTL."""
        if not self.available:
            return False
        try:
            encoded = {k: json.dumps(v) for k, v in mapping.items()}
        except TypeError:
            logger.warning("Hash for %s is not JSON serializable", key)
            return False
        try:
            self.client.hset(self._k(key), mapping=encoded)
            if ttl:
                self.client.expire(self._k(key), ttl)
        except _UNAVAILABLE:
            self._failed("set_hash")
            return False
        self.breaker.record_success()
        return True

    def get_hash(self, key: str) -> dict[str, Any] | None:
        """Get all fields of a hash."""
        if not self.available:
            return None
        try:
            raw: dict[str, str] = self.client.hgetall(self._k(key))  # type: ignore[assignment]
        except _UNAVAILABLE:
            self._failed("get_hash")
            return None
        self.breaker.record_success()
        if not raw:
            return None
        try:
            return {k: json.loads(v) for k, v in raw.items()}
        except json.JSONDecodeError:
            logger.warning("Dropping undecodable cache hash %s", key)
            self.delete(key)
            return None


def get_redis() -> RedisClient:
    """Get the singleton RedisClient instance."""
    return RedisClient.get_instance()
