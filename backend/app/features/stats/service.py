"""Per-user listening stats, aggregated in SQL and cached in ``user_stats``.

Lists are bounded (``STATS_TOP_LIMIT`` entries per section) and genre lookups
never hit MusicBrainz in the request path (see ``genres.py``).
"""

from __future__ import annotations

from collections import Counter
from datetime import timedelta
from typing import TYPE_CHECKING

from app.core.config import settings
from app.db.base import utcnow, utcnow_naive
from app.features.stats.genres import GenreService
from app.features.stats.models import UserStatsModel
from app.features.stats.repository import StatsRepository
from app.features.stats.schemas import (
    DailyPlays,
    NamedPlays,
    StatsSong,
    TopSong,
    UserStats,
)

if TYPE_CHECKING:
    from datetime import datetime

    from sqlalchemy.orm import Session

# Maximum entries stored per section (top songs/artists/genres).
STATS_TOP_LIMIT = 100


def _naive(value: datetime) -> datetime:
    return value.replace(tzinfo=None) if value.tzinfo else value


class StatsService:
    """Per-user listening stats, computed from history and cached in user_stats."""

    def __init__(
        self,
        db: Session,
        *,
        repository: StatsRepository | None = None,
        genres: GenreService | None = None,
    ) -> None:
        self.db = db
        self.stats = repository or StatsRepository(db)
        self.genres = genres or GenreService(db, repository=self.stats)

    def get_stats(self, *, user_id: str, force: bool = False) -> UserStats:
        snapshot = self.stats.snapshot(user_id)
        if (
            not force
            and snapshot is not None
            and snapshot.last_calculated_at is not None
        ):
            age = (utcnow_naive() - _naive(snapshot.last_calculated_at)).total_seconds()
            if age < settings.STATS_CACHE_TTL_SECONDS:
                return UserStats.model_validate(
                    {
                        "total_plays": snapshot.total_plays,
                        "total_play_time": snapshot.total_play_time,
                        "plays_last_30_days": snapshot.plays_last_30_days or [],
                        "top_songs": snapshot.top_songs or [],
                        "top_artists": snapshot.top_artists or [],
                        "genres": snapshot.genres or [],
                        "cached": True,
                    }
                )
        return self.recalculate(user_id=user_id)

    def get_top_artists(
        self, *, user_id: str, limit: int = 10, offset: int = 0
    ) -> list[NamedPlays]:
        return self.get_stats(user_id=user_id).top_artists[offset : offset + limit]

    def get_top_songs(
        self, *, user_id: str, limit: int = 10, offset: int = 0
    ) -> list[TopSong]:
        return self.get_stats(user_id=user_id).top_songs[offset : offset + limit]

    def get_genres(
        self, *, user_id: str, limit: int = 10, offset: int = 0
    ) -> list[NamedPlays]:
        return self.get_stats(user_id=user_id).genres[offset : offset + limit]

    def recalculate(self, *, user_id: str) -> UserStats:
        total_plays, total_play_time = self.stats.totals(user_id)
        song_plays = self.stats.plays_per_song(user_id)
        song_ids = [song_id for song_id, _ in song_plays]
        songs = self.stats.songs(song_ids[:STATS_TOP_LIMIT])
        top_songs = [
            TopSong(
                count=count,
                song=StatsSong(
                    id=song.id,
                    title=song.title,
                    uploader=song.uploader,
                    thumbnail=song.thumbnail,
                    duration=song.duration,
                ),
            )
            for song_id, count in song_plays[:STATS_TOP_LIMIT]
            if (song := songs.get(song_id)) is not None
        ]
        artist_plays = self._artist_plays(song_plays)
        result = UserStats(
            total_plays=total_plays,
            total_play_time=total_play_time,
            plays_last_30_days=self._plays_last_30_days(user_id),
            top_songs=top_songs,
            top_artists=[
                NamedPlays(name=name, plays=plays)
                for name, plays in artist_plays.most_common(STATS_TOP_LIMIT)
            ],
            genres=self._genre_plays(artist_plays),
            cached=False,
        )
        self._store_snapshot(user_id, result)
        return result

    def _plays_last_30_days(self, user_id: str) -> list[DailyPlays]:
        since = utcnow_naive() - timedelta(days=30)
        daily = Counter(
            _naive(played_at).date().isoformat()
            for played_at in self.stats.played_at_since(user_id, since)
        )
        return [
            DailyPlays(date=day, plays=plays) for day, plays in sorted(daily.items())
        ]

    def _artist_plays(self, song_plays: list[tuple[str, int]]) -> Counter[str]:
        """Plays per credited artist; falls back to the uploader name."""
        song_ids = [song_id for song_id, _ in song_plays]
        names_by_song = self.stats.artist_names_by_song(song_ids)
        missing = [song_id for song_id in song_ids if song_id not in names_by_song]
        uploaders = {
            song.id: song.uploader
            for song in self.stats.songs(missing).values()
            if song.uploader
        }
        plays: Counter[str] = Counter()
        for song_id, count in song_plays:
            names = names_by_song.get(song_id) or (
                [uploaders[song_id]] if song_id in uploaders else []
            )
            for name in names:
                plays[name] += count
        return plays

    def _genre_plays(self, artist_plays: Counter[str]) -> list[NamedPlays]:
        # Genres are resolved once per artist and only for the most-played
        # artists, from stored/cached data (no network in the request path).
        genre_plays: Counter[str] = Counter()
        for name, plays in artist_plays.most_common(settings.STATS_GENRES_MAX_ARTISTS):
            for genre in self.genres.cached_artist_genres(name):
                genre_plays[genre] += plays
        return [
            NamedPlays(name=name, plays=plays)
            for name, plays in genre_plays.most_common(STATS_TOP_LIMIT)
        ]

    def _store_snapshot(self, user_id: str, data: UserStats) -> None:
        payload = data.model_dump(exclude={"cached"})
        snapshot = self.stats.snapshot(user_id)
        if snapshot is None:
            snapshot = UserStatsModel(user_id=user_id)
            self.stats.add_snapshot(snapshot)
        snapshot.total_plays = payload["total_plays"]
        snapshot.total_play_time = payload["total_play_time"]
        snapshot.top_songs = payload["top_songs"]
        snapshot.top_artists = payload["top_artists"]
        snapshot.genres = payload["genres"]
        snapshot.plays_last_30_days = payload["plays_last_30_days"]
        snapshot.last_calculated_at = utcnow()
        self.db.commit()
