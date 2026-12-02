"""Best-effort genre resolution for artist names.

Genres for an artist name come from, in order:

1. A materialized :class:`ArtistModel` whose ``genres`` column is populated.
2. The shared cache (``genres:artist:<name>``), filled by the worker.

Request handlers never call MusicBrainz: a cache miss records the name under
``genres:pending:<name>`` and the background worker
(:func:`GenreService.resolve_pending`) looks it up through the shared,
rate-limited MusicBrainz client. Empty results are cached too, so an artist
with no MusicBrainz data isn't re-queried for a month.
"""

from __future__ import annotations

import logging
from typing import TYPE_CHECKING

from app.core.config import settings
from app.features.artists.enrichment import ArtistEnricher
from app.features.stats.repository import StatsRepository
from app.integrations.cache import get_redis, memory_cache

if TYPE_CHECKING:
    from sqlalchemy.orm import Session

logger = logging.getLogger(__name__)

CACHE_PREFIX = "genres:artist:"
PENDING_PREFIX = "genres:pending:"
PENDING_TTL_SECONDS = 7 * 24 * 60 * 60
MAX_GENRES = 10


def _normalize(name: str) -> str:
    return (name or "").strip().lower()


class GenreService:
    """Resolve genre tags for artist names."""

    def __init__(
        self, db: Session, *, repository: StatsRepository | None = None
    ) -> None:
        self.db = db
        self.stats = repository or StatsRepository(db)

    def cached_artist_genres(self, name: str) -> list[str]:
        """Genres without any network call; schedules a lookup on a miss."""
        normalized = _normalize(name)
        if not normalized:
            return []
        stored = self.stats.artist_genres(normalized)
        if stored:
            return stored[:MAX_GENRES]
        key = CACHE_PREFIX + normalized
        cached = memory_cache.get(key)
        if cached is None:
            cached = get_redis().get(key)
        if isinstance(cached, list):
            return [str(genre) for genre in cached][:MAX_GENRES]
        get_redis().set(PENDING_PREFIX + normalized, name.strip(), PENDING_TTL_SECONDS)
        return []

    @staticmethod
    def resolve_pending(limit: int = 20) -> int:
        """Worker step: resolve queued artist names via MusicBrainz."""
        redis = get_redis()
        resolved = 0
        for pending_key in redis.scan(PENDING_PREFIX + "*", limit=limit):
            name = redis.get(pending_key)
            normalized = pending_key.removeprefix(PENDING_PREFIX)
            genres = GenreService._resolve_musicbrainz(str(name or normalized))
            if redis.set(
                CACHE_PREFIX + normalized, genres, settings.GENRES_CACHE_TTL_SECONDS
            ):
                redis.delete(pending_key)
            resolved += 1
        return resolved

    @staticmethod
    def _resolve_musicbrainz(name: str) -> list[str]:
        """Search MusicBrainz and return genres from the best matching artist."""
        for result in ArtistEnricher.search(name, limit=3):
            musicbrainz_id = result.get("id")
            if not musicbrainz_id:
                continue
            genres = ArtistEnricher.artist_genres(str(musicbrainz_id))
            if genres:
                return genres[:MAX_GENRES]
        return []
