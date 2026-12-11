"""History-based song suggestions and seed-based radio generation.

Recommendations read the per-user stats snapshot (top artists / top songs /
genres) plus followed artists, then pull fresh songs through the cached
YouTube search service, preferring YTMusic's song-filtered results when they
are available. Radio generation seeds from a genre, artist, or mood and
assembles a shuffled batch of songs, excluding songs the user recently played;
mood radio is enriched with a curated YTMusic mood playlist.

Assembled batches are cached in-process for a short TTL; the underlying
YouTube searches are already cached for 24 hours, so polling the radio near
the end of the queue stays cheap.
"""

from __future__ import annotations

import logging
import random
import time
from typing import TYPE_CHECKING, Any

from app.core.config import settings
from app.core.exceptions import BadRequestError
from app.core.messages import Messages
from app.features.artists.catalog import ArtistCatalogService
from app.features.recommendations.moods import MOODS
from app.features.recommendations.repository import RecommendationRepository
from app.features.recommendations.schemas import (
    Mood,
    RadioGenre,
    RadioStation,
    UserSeeds,
)
from app.features.songs.schemas import SongOut
from app.features.songs.service import SongService
from app.features.stats.service import StatsService
from app.features.users.repository import UserRepository
from app.integrations.youtube.ytdlp import YouTubeError, youtube_service
from app.integrations.ytmusic.client import ytmusic_service

if TYPE_CHECKING:
    from sqlalchemy.orm import Session

    from app.features.artists.models import ArtistModel
    from app.features.users.models import UserModel

logger = logging.getLogger(__name__)

RADIO_DEFAULT_COUNT = 25
RADIO_MAX_COUNT = 50
RECOMMENDATIONS_DEFAULT_LIMIT = 20
RECOMMENDATIONS_MAX_LIMIT = 50
# Curated playlists sampled per genre when seeding radio candidates.
MAX_MATCHED_MOODS = 2

_REC_TTL_SECONDS = 30 * 60
_rec_cache: dict[str, tuple[float, list[dict[str, Any]]]] = {}


class RecommendationsService:
    """Recommendation and radio generation."""

    def __init__(
        self, db: Session, *, repository: RecommendationRepository | None = None
    ) -> None:
        self.db = db
        self.repo = repository or RecommendationRepository(db)

    @staticmethod
    def get_moods() -> list[Mood]:
        return [Mood.model_validate(mood) for mood in MOODS]

    @staticmethod
    def get_genres() -> list[RadioGenre]:
        """Global genre picker built from YTMusic's curated mood/genre catalog.

        Each genre groups a few playlists so the UI can preview (and seed)
        it independently of the user's listening history.
        """
        by_name: dict[str, dict[str, Any]] = {}
        for playlist in ytmusic_service.mood_catalog():
            name = (playlist.get("title") or "").strip()
            if not name or not playlist.get("playlistId"):
                continue
            entry = by_name.setdefault(name.casefold(), {"name": name, "playlists": []})
            entry["playlists"].append(
                {
                    "id": playlist.get("playlistId"),
                    "title": playlist.get("title") or "Untitled",
                    "thumbnail": playlist.get("thumbnail") or "",
                }
            )
        genres = [entry for entry in by_name.values() if entry["playlists"]]
        for entry in genres:
            entry["playlists"] = entry["playlists"][:4]
        genres.sort(key=lambda entry: entry["name"].casefold())
        return [RadioGenre.model_validate(entry) for entry in genres]

    def get_user_seeds(self, user: UserModel) -> UserSeeds:
        """Genres and artists the UI can offer as radio seeds.

        Explicit ``favorite_genres`` come first, followed by genres inferred
        from listening history (deduplicated case-insensitively).
        """
        stats = StatsService(self.db)
        explicit = [g for g in (user.favorite_genres or []) if isinstance(g, str)]
        listened = [g.name for g in stats.get_genres(user_id=user.id, limit=8)]
        merged: list[str] = []
        seen: set[str] = set()
        for raw in [*explicit, *listened]:
            key = raw.strip().lower()
            if key and key not in seen:
                seen.add(key)
                merged.append(raw.strip())
        return UserSeeds(
            genres=merged, top_artists=stats.get_top_artists(user_id=user.id, limit=6)
        )

    def get_for_user(self, *, user_id: str, limit: int) -> list[SongOut]:
        """Suggest songs based on listening history and followed artists."""
        cache_key = f"rec:user:{user_id}"
        cached = _get_cached(cache_key)
        if cached is not None:
            return _songs(cached[:limit])

        seen = self.repo.recent_song_ids(user_id, limit=200)
        stats = StatsService(self.db).get_stats(user_id=user_id).model_dump()

        songs: list[dict[str, Any]] = []
        for name in self._suggestion_seeds(user_id, stats):
            songs.extend(
                song for song in _search_track_songs(name) if _track_unseen(song, seen)
            )
            if len(songs) >= limit * 3:
                break

        song_service = SongService(self.db)
        for song_id in _top_song_ids(stats, count=3):
            for related in song_service.library_related(song_id, limit=6):
                song = related.model_dump()
                if _track_unseen(song, seen):
                    songs.append(song)

        random.shuffle(songs)
        result = songs[:limit]
        _set_cached(cache_key, result)
        return _songs(result)

    def get_radio_songs(
        self, *, user_id: str, seed_type: str, seed_value: str, count: int
    ) -> RadioStation:
        """Generate a shuffled batch of songs from a genre/artist/mood seed."""
        seed_type = seed_type.strip().lower()
        seed_value = seed_value.strip()
        cache_key = f"radio:{user_id}:{seed_type}:{seed_value.lower()}"
        cached = _get_cached(cache_key)
        if cached is not None:
            return _radio_response(seed_type, seed_value, cached[:count])

        seen = self.repo.recent_song_ids(user_id, limit=100)
        candidates: list[dict[str, Any]] = []

        if seed_type == "mood":
            mood = next((m for m in MOODS if m["id"] == seed_value.lower()), None)
            if mood is None:
                raise BadRequestError(Messages.MOOD_NOT_FOUND)
            for genre in mood["genres"]:
                self._collect_genre_songs(genre, candidates, seen)
            _enrich_mood_playlist(mood, candidates, seen)
        elif seed_type == "genre":
            for genre in _split_genre_seed(seed_value):
                self._collect_genre_songs(genre, candidates, seen)
                _enrich_genre_playlists(genre, candidates, seen)
        elif seed_type == "artist":
            artist = self.repo.published_artist(seed_value)
            if artist is not None:
                candidates.extend(
                    song
                    for song in _search_track_songs(artist.name)
                    if _track_unseen(song, seen)
                )
        else:
            raise BadRequestError(Messages.INVALID_SEED_TYPE)

        random.shuffle(candidates)
        result = candidates[:count]
        _set_cached(cache_key, result)
        return _radio_response(seed_type, seed_value, result)

    def _suggestion_seeds(self, user_id: str, stats: dict[str, Any]) -> list[str]:
        """Seed artist names: top listened artists plus a couple followed artists."""
        seeds: list[str] = []
        for entry in stats.get("top_artists", [])[:3]:
            name = entry.get("name")
            if name and name not in seeds:
                seeds.append(name)
        user = UserRepository(self.db).get(user_id)
        if user is not None:
            for artist in ArtistCatalogService(self.db).get_following_artists(user)[:2]:
                if artist.name and artist.name not in seeds:
                    seeds.append(artist.name)
        return seeds

    def _artists_for_genre(
        self, genre: str, *, limit: int = settings.ARTIST_SUGGESTIONS_TOP_ARTISTS
    ) -> list[ArtistModel]:
        """Popular artists whose enriched genres contain ``genre``."""
        target = genre.strip().lower()
        if not target:
            return []
        matches: list[ArtistModel] = []
        for artist in self.repo.popular_artists_with_genres():
            if any(
                isinstance(value, str) and value.strip().lower() == target
                for value in artist.genres or []
            ):
                matches.append(artist)
                if len(matches) >= limit:
                    break
        return matches

    def _collect_genre_songs(
        self, genre: str, candidates: list[dict[str, Any]], seen: set[str]
    ) -> None:
        """Append songs matching ``genre`` (artist-first, direct search fallback)."""
        artists = self._artists_for_genre(genre)
        queries = [artist.name for artist in artists] or [f"{genre} songs"]
        for query in queries:
            candidates.extend(
                song for song in _search_track_songs(query) if _track_unseen(song, seen)
            )


def _songs(items: list[dict[str, Any]]) -> list[SongOut]:
    return [SongOut.model_validate(item) for item in items]


def _radio_response(
    seed_type: str, seed_value: str, songs: list[dict[str, Any]]
) -> RadioStation:
    return RadioStation(
        seed_type=seed_type,
        seed_value=seed_value,
        count=len(songs),
        songs=_songs(songs),
    )


def _top_song_ids(stats: dict[str, Any], *, count: int) -> list[str]:
    """Ids of the user's most-played songs."""
    song_ids: list[str] = []
    for entry in stats.get("top_songs", [])[:count]:
        song_id = (entry.get("song") or {}).get("id")
        if song_id:
            song_ids.append(song_id)
    return song_ids


def _track_unseen(song: dict[str, Any], seen: set[str]) -> bool:
    """Add ``song`` to ``seen``; return True if it wasn't already there."""
    song_id = song.get("id")
    if song_id and song_id not in seen:
        seen.add(song_id)
        return True
    return False


def _search_songs(query: str) -> list[dict[str, Any]]:
    """Run a cached YouTube search and return just the songs."""
    try:
        return youtube_service.search_songs(query)[0]
    except YouTubeError:
        logger.info("YouTube search failed for %r", query)
        return []


def _search_track_songs(query: str) -> list[dict[str, Any]]:
    """Prefer YTMusic song-filtered results; fall back to generic YouTube search."""
    songs = ytmusic_service.search_songs(query)
    return songs if songs else _search_songs(query)


def _split_genre_seed(seed_value: str) -> list[str]:
    """Split a (possibly comma-separated) genre seed into unique genres."""
    genres: list[str] = []
    seen: set[str] = set()
    for part in seed_value.split(","):
        genre = part.strip()
        key = genre.casefold()
        if key and key not in seen:
            seen.add(key)
            genres.append(genre)
    return genres


def _enrich_genre_playlists(
    genre: str,
    candidates: list[dict[str, Any]],
    seen: set[str],
) -> None:
    """Append tracks from curated YTMusic playlists matching ``genre``."""
    target = genre.strip().casefold()
    if not target:
        return
    matched = 0
    for playlist in ytmusic_service.mood_catalog():
        title = (playlist.get("title") or "").casefold()
        if not title or target not in title:
            continue
        for song in ytmusic_service.playlist_songs(playlist["playlistId"], limit=10):
            if song["id"] not in seen:
                seen.add(song["id"])
                candidates.append(song)
        matched += 1
        if matched >= MAX_MATCHED_MOODS:
            break


def _enrich_mood_playlist(
    mood: dict[str, Any],
    candidates: list[dict[str, Any]],
    seen: set[str],
) -> None:
    """Append tracks from a matching curated YTMusic mood playlist."""
    playlist = ytmusic_service.find_mood_playlist(mood)
    if playlist is None:
        return
    for song in ytmusic_service.playlist_songs(playlist["playlistId"], limit=10):
        if song["id"] not in seen:
            seen.add(song["id"])
            candidates.append(song)


def _get_cached(key: str) -> list[dict[str, Any]] | None:
    item = _rec_cache.get(key)
    if item is None:
        return None
    created_at, value = item
    if time.monotonic() - created_at > _REC_TTL_SECONDS:
        _rec_cache.pop(key, None)
        return None
    return value


def _set_cached(key: str, value: list[dict[str, Any]]) -> None:
    _rec_cache[key] = (time.monotonic(), value)
