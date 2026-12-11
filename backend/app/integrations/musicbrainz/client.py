"""Shared MusicBrainz client: one process-wide rate gate and response cache.

MusicBrainz asks clients to stay at or below one request per second. Every
MusicBrainz caller in the app (artist enrichment, genre resolution, recording
and release enrichment) goes through :data:`musicbrainz_client`, so they all
share the same 1.05s gate and the same 24h response cache.
"""

from __future__ import annotations

import logging
import re
import threading
import time
import unicodedata
from collections import OrderedDict
from datetime import UTC, datetime
from email.utils import parsedate_to_datetime
from typing import TYPE_CHECKING, Any

import httpx

if TYPE_CHECKING:
    from collections.abc import Callable

logger = logging.getLogger(__name__)

BASE_URL = "https://musicbrainz.org/ws/2"
USER_AGENT = (
    "MeloraMusicStream/1.0 "
    "(https://github.com/sachin-acharya-projects/melora-music-stream)"
)
REQUEST_INTERVAL_SECONDS = 1.05
MAX_ATTEMPTS = 3
CACHE_TTL_SECONDS = 24 * 60 * 60
CACHE_MAX_ENTRIES = 512
TIMEOUT_SECONDS = 15
_RETRYABLE_STATUS = frozenset({429, 500, 502, 503, 504})

_CacheKey = tuple[str, tuple[tuple[str, str], ...]]


class MusicBrainzError(Exception):
    """MusicBrainz could not be reached or returned an unusable response."""


class UnexpectedResponseError(MusicBrainzError):
    def __init__(self) -> None:
        super().__init__("Unexpected MusicBrainz response")


class RetriesExhaustedError(MusicBrainzError):
    def __init__(self) -> None:
        super().__init__("MusicBrainz request exhausted retries")


def normalize_music_text(value: str) -> str:
    """Casefolded, accent-free alphanumerics for strict name/title matching."""
    decomposed = unicodedata.normalize("NFKD", value).casefold()
    plain = "".join(ch for ch in decomposed if not unicodedata.combining(ch))
    return re.sub(r"[^a-z0-9]+", "", plain)


def quote_query_value(value: str) -> str:
    """Escape a value for a quoted Lucene term."""
    return value.replace("\\", "\\\\").replace('"', '\\"')


def retry_delay(response: httpx.Response | None, attempt: int) -> float:
    """Bounded retry delay, honoring a valid Retry-After header."""
    if response is not None:
        retry_after = response.headers.get("Retry-After")
        if retry_after:
            try:
                return min(30.0, max(0.0, float(retry_after)))
            except ValueError:
                try:
                    retry_at = parsedate_to_datetime(retry_after)
                except (TypeError, ValueError, OverflowError):
                    retry_at = None
                if retry_at is not None:
                    if retry_at.tzinfo is None:
                        retry_at = retry_at.replace(tzinfo=UTC)
                    return min(
                        30.0,
                        max(0.0, (retry_at - datetime.now(UTC)).total_seconds()),
                    )
    return float(min(8.0, 1.0 * (2 ** (attempt - 1))))


class MusicBrainzClient:
    """Rate-limited, cached, retrying MusicBrainz JSON client."""

    def __init__(
        self,
        *,
        interval_seconds: float = REQUEST_INTERVAL_SECONDS,
        sleep: Callable[[float], None] = time.sleep,
    ) -> None:
        self._interval = interval_seconds
        self._sleep = sleep
        self._gate = threading.Lock()
        self._last_request = 0.0
        self._cache: OrderedDict[_CacheKey, tuple[float, dict[str, Any]]] = (
            OrderedDict()
        )
        self._cache_lock = threading.Lock()

    def clear_cache(self) -> None:
        with self._cache_lock:
            self._cache.clear()

    @staticmethod
    def _key(url: str, params: dict[str, str]) -> _CacheKey:
        return url, tuple(sorted((str(k), str(v)) for k, v in params.items()))

    def _cached(self, key: _CacheKey) -> dict[str, Any] | None:
        now = time.monotonic()
        with self._cache_lock:
            cached = self._cache.get(key)
            if cached is None:
                return None
            expires_at, payload = cached
            if expires_at > now:
                self._cache.move_to_end(key)
                return payload
            self._cache.pop(key, None)
            return None

    def _store(self, key: _CacheKey, payload: dict[str, Any]) -> None:
        with self._cache_lock:
            self._cache[key] = (time.monotonic() + CACHE_TTL_SECONDS, payload)
            self._cache.move_to_end(key)
            while len(self._cache) > CACHE_MAX_ENTRIES:
                self._cache.popitem(last=False)

    def _wait_for_gate(self) -> None:
        with self._gate:
            wait = self._interval - (time.monotonic() - self._last_request)
            if wait > 0:
                self._sleep(wait)
            self._last_request = time.monotonic()

    def get(self, path: str, params: dict[str, str]) -> dict[str, Any]:
        """GET ``BASE_URL/path`` as JSON. Raises :class:`MusicBrainzError`.

        Rate limits and temporary upstream/network failures are retried;
        exhausted failures are raised so database-backed queues can apply
        durable exponential retries.
        """
        url = f"{BASE_URL}/{path.lstrip('/')}"
        key = self._key(url, params)
        cached = self._cached(key)
        if cached is not None:
            return cached

        for attempt in range(1, MAX_ATTEMPTS + 1):
            self._wait_for_gate()
            response: httpx.Response | None = None
            try:
                response = httpx.get(
                    url,
                    params=params,
                    headers={"User-Agent": USER_AGENT},
                    timeout=TIMEOUT_SECONDS,
                )
            except httpx.RequestError as exc:
                if attempt >= MAX_ATTEMPTS:
                    raise MusicBrainzError(str(exc)) from exc
                delay = retry_delay(None, attempt)
                logger.warning(
                    "MusicBrainz request failed; retrying in %.1fs (attempt %s/%s)",
                    delay,
                    attempt,
                    MAX_ATTEMPTS,
                )
                self._sleep(delay)
                continue

            if response.status_code in _RETRYABLE_STATUS and attempt < MAX_ATTEMPTS:
                delay = retry_delay(response, attempt)
                logger.warning(
                    "MusicBrainz returned HTTP %s; retrying in %.1fs (attempt %s/%s)",
                    response.status_code,
                    delay,
                    attempt,
                    MAX_ATTEMPTS,
                )
                self._sleep(delay)
                continue
            try:
                response.raise_for_status()
                payload = response.json()
            except (httpx.HTTPStatusError, ValueError) as exc:
                raise MusicBrainzError(str(exc)) from exc
            if not isinstance(payload, dict):
                raise UnexpectedResponseError
            self._store(key, payload)
            return payload

        raise RetriesExhaustedError

    # -- typed helpers ----------------------------------------------------
    def search_artists(self, name: str, *, limit: int = 5) -> list[dict[str, Any]]:
        data = self.get(
            "artist",
            {
                "query": f'"{quote_query_value(name)}"',
                "fmt": "json",
                "limit": str(limit),
            },
        )
        artists = data.get("artists", [])
        return (
            [a for a in artists if isinstance(a, dict)]
            if isinstance(artists, list)
            else []
        )

    def artist_genres(self, mbid: str) -> list[str]:
        """Genre tags of an artist (only returned by a lookup with inc=genres)."""
        data = self.get(f"artist/{mbid}", {"fmt": "json", "inc": "genres"})
        genres = [g.get("name") for g in data.get("genres", []) if isinstance(g, dict)]
        return [g for g in genres if g][:10]

    def search_recordings(self, query: str, *, limit: int = 10) -> list[dict[str, Any]]:
        data = self.get(
            "recording", {"query": query, "fmt": "json", "limit": str(limit)}
        )
        return [r for r in data.get("recordings", []) if isinstance(r, dict)]

    def recording(self, mbid: str) -> dict[str, Any]:
        return self.get(f"recording/{mbid}", {"fmt": "json", "inc": "isrcs+artists"})

    def search_releases(self, query: str, *, limit: int = 10) -> list[dict[str, Any]]:
        data = self.get("release", {"query": query, "fmt": "json", "limit": str(limit)})
        return [r for r in data.get("releases", []) if isinstance(r, dict)]

    def release(self, mbid: str) -> dict[str, Any]:
        return self.get(
            f"release/{mbid}",
            {"fmt": "json", "inc": "recordings+artist-credits+release-groups"},
        )


musicbrainz_client = MusicBrainzClient()
