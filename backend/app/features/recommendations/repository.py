"""Queries used by recommendations and radio."""

from __future__ import annotations

from typing import TYPE_CHECKING

from sqlalchemy import func, or_

from app.features.artists.models import ArtistModel
from app.features.history.models import ListeningHistoryModel

if TYPE_CHECKING:
    from sqlalchemy.orm import Session

GENRE_SCAN_LIMIT = 200


class RecommendationRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def recent_song_ids(self, user_id: str, *, limit: int) -> set[str]:
        rows = (
            self.db.query(ListeningHistoryModel.song_id)
            .filter(ListeningHistoryModel.user_id == user_id)
            .order_by(ListeningHistoryModel.played_at.desc())
            .limit(limit)
        )
        return {row[0] for row in rows if row[0]}

    def published_artist(self, seed: str) -> ArtistModel | None:
        """Published artist by slug or id, else by case-insensitive name."""
        published = ArtistModel.is_published.is_(True)
        artist = (
            self.db.query(ArtistModel)
            .filter(or_(ArtistModel.slug == seed, ArtistModel.id == seed), published)
            .order_by((ArtistModel.slug == seed).desc())
            .first()
        )
        if artist is not None:
            return artist
        return (
            self.db.query(ArtistModel)
            .filter(func.lower(ArtistModel.name) == seed.lower(), published)
            .first()
        )

    def popular_artists_with_genres(self) -> list[ArtistModel]:
        return (
            self.db.query(ArtistModel)
            .filter(ArtistModel.genres.isnot(None), ArtistModel.is_published.is_(True))
            .order_by(ArtistModel.follower_count.desc())
            .limit(GENRE_SCAN_LIMIT)
            .all()
        )
