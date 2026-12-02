"""Album persistence: the only place album queries run."""

from __future__ import annotations

from typing import TYPE_CHECKING

from sqlalchemy import select

from app.db.associations import album_favorites
from app.db.base import utcnow
from app.features.albums.models import AlbumModel
from app.features.releases.models import ReleaseModel

if TYPE_CHECKING:
    from datetime import datetime

    from sqlalchemy.orm import Session


class AlbumRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get_by_browse_id(self, browse_id: str) -> AlbumModel | None:
        return (
            self.db.query(AlbumModel).filter(AlbumModel.browse_id == browse_id).first()
        )

    def add(self, album: AlbumModel) -> None:
        self.db.add(album)

    def unique_release_id(self, browse_id: str, artist_id: str | None) -> str | None:
        """The release id when ``browse_id`` identifies exactly one release."""
        query = self.db.query(ReleaseModel.id).filter(
            ReleaseModel.browse_id == browse_id
        )
        if artist_id:
            query = query.filter(ReleaseModel.artist_id == artist_id)
        matches = query.limit(2).all()
        return matches[0][0] if len(matches) == 1 else None

    def is_favorite(self, user_id: str, album_id: str) -> bool:
        hit = self.db.execute(
            select(album_favorites.c.album_id).where(
                album_favorites.c.user_id == user_id,
                album_favorites.c.album_id == album_id,
            )
        ).first()
        return hit is not None

    def add_favorite(self, user_id: str, album_id: str) -> None:
        self.db.execute(
            album_favorites.insert().values(
                user_id=user_id, album_id=album_id, created_at=utcnow()
            )
        )

    def remove_favorite(self, user_id: str, album_id: str) -> bool:
        result = self.db.execute(
            album_favorites.delete().where(
                album_favorites.c.user_id == user_id,
                album_favorites.c.album_id == album_id,
            )
        )
        return bool(result.rowcount)  # type: ignore[attr-defined]

    def list_favorites(self, user_id: str) -> list[tuple[AlbumModel, datetime]]:
        rows = (
            self.db.query(AlbumModel, album_favorites.c.created_at)
            .join(album_favorites, AlbumModel.id == album_favorites.c.album_id)
            .filter(album_favorites.c.user_id == user_id)
            .order_by(album_favorites.c.created_at.desc())
            .all()
        )
        return [(album, favorited_at) for album, favorited_at in rows]
