"""Listening-history aggregates for stats (computed in SQL, bounded)."""

from __future__ import annotations

from typing import TYPE_CHECKING

from sqlalchemy import func

from app.db.associations import song_artist
from app.features.artists.models import ArtistModel
from app.features.history.models import ListeningHistoryModel
from app.features.songs.models import SongModel
from app.features.stats.models import UserStatsModel

if TYPE_CHECKING:
    from datetime import datetime

    from sqlalchemy.orm import Session


class StatsRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def snapshot(self, user_id: str) -> UserStatsModel | None:
        return (
            self.db.query(UserStatsModel)
            .filter(UserStatsModel.user_id == user_id)
            .first()
        )

    def add_snapshot(self, snapshot: UserStatsModel) -> None:
        self.db.add(snapshot)

    def totals(self, user_id: str) -> tuple[int, int]:
        """(play count, summed play duration in seconds)."""
        count, duration = (
            self.db.query(
                func.count(ListeningHistoryModel.id),
                func.coalesce(func.sum(ListeningHistoryModel.play_duration), 0),
            )
            .filter(ListeningHistoryModel.user_id == user_id)
            .one()
        )
        return int(count or 0), int(duration or 0)

    def played_at_since(self, user_id: str, since: datetime) -> list[datetime]:
        """Timestamps of plays in a window (bounded by the window size)."""
        return [
            played_at
            for (played_at,) in self.db.query(ListeningHistoryModel.played_at).filter(
                ListeningHistoryModel.user_id == user_id,
                ListeningHistoryModel.played_at >= since,
            )
            if played_at is not None
        ]

    def plays_per_song(self, user_id: str) -> list[tuple[str, int]]:
        """(song_id, plays) for every song the user played, most played first."""
        plays = func.count(ListeningHistoryModel.id)
        rows = (
            self.db.query(ListeningHistoryModel.song_id, plays)
            .filter(
                ListeningHistoryModel.user_id == user_id,
                ListeningHistoryModel.song_id.isnot(None),
            )
            .group_by(ListeningHistoryModel.song_id)
            .order_by(plays.desc(), ListeningHistoryModel.song_id)
            .all()
        )
        return [(str(song_id), int(count)) for song_id, count in rows]

    def songs(self, song_ids: list[str]) -> dict[str, SongModel]:
        if not song_ids:
            return {}
        return {
            song.id: song
            for song in self.db.query(SongModel).filter(SongModel.id.in_(song_ids))
        }

    def artist_names_by_song(self, song_ids: list[str]) -> dict[str, list[str]]:
        names: dict[str, list[str]] = {}
        if not song_ids:
            return names
        rows = (
            self.db.query(song_artist.c.song_id, ArtistModel.name)
            .join(ArtistModel, ArtistModel.id == song_artist.c.artist_id)
            .filter(song_artist.c.song_id.in_(song_ids))
        )
        for song_id, name in rows:
            if name:
                names.setdefault(str(song_id), []).append(str(name))
        return names

    def artist_genres(self, normalized_name: str) -> list[str] | None:
        genres = (
            self.db.query(ArtistModel.genres)
            .filter(func.lower(ArtistModel.name) == normalized_name)
            .first()
        )
        return list(genres[0]) if genres and genres[0] else None
