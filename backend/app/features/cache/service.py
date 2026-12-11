"""User-triggered eviction of cached search/stream results."""

from __future__ import annotations

import re
from typing import TYPE_CHECKING

from app.core.config import settings
from app.core.exceptions import RateLimitedError
from app.core.rate_limit import MemoryRateLimiter, rate_limiter
from app.features.cache.schemas import CacheInvalidateResponse
from app.integrations.cache import invalidate_cache

if TYPE_CHECKING:
    from collections.abc import Callable

    from app.features.cache.schemas import CacheInvalidateRequest


class InvalidationBudgetExceededError(RateLimitedError):
    default_detail = "Too many cache refreshes. Try again later."


class InvalidationCooldownError(RateLimitedError):
    default_detail = "This result was refreshed recently. Try again in a few minutes."


def normalize_key(scope: str, key: str) -> str:
    """Normalize an invalidation key the same way the cache tiers do."""
    if scope == "search":
        return re.sub(r"\s+", " ", key.strip().casefold())
    return key.strip()


class CacheService:
    """Rate-limited cache invalidation on behalf of a user."""

    def __init__(
        self,
        *,
        limiter: MemoryRateLimiter = rate_limiter,
        invalidate: Callable[[str], object] = invalidate_cache,
    ) -> None:
        self.limiter = limiter
        self.invalidate_key = invalidate

    def invalidate(
        self, *, user_id: str, data: CacheInvalidateRequest
    ) -> CacheInvalidateResponse:
        """Evict one entry.

        Each user has an invalidation budget per window, and each target key a
        cooldown, so the underlying YouTube results are not re-fetched in a
        tight loop.
        """
        if not self.limiter.allow(
            f"inv:user:{user_id}",
            settings.CACHE_INVALIDATE_LIMIT,
            settings.CACHE_INVALIDATE_WINDOW_SECONDS,
        ):
            raise InvalidationBudgetExceededError

        key = normalize_key(data.scope, data.key)
        cooldown_key = f"invcd:{data.scope}:{key}"
        if self.limiter.blocked(
            cooldown_key, settings.CACHE_INVALIDATE_COOLDOWN_SECONDS
        ):
            raise InvalidationCooldownError

        self.limiter.mark(cooldown_key)
        self.invalidate_key(f"{data.scope}:{key}")
        return CacheInvalidateResponse(status="invalidated", scope=data.scope, key=key)
