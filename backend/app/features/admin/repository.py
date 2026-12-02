"""Admin persistence: catalog/user listings, dashboard counts, settings row."""

from __future__ import annotations

from typing import TYPE_CHECKING, Any

from sqlalchemy import func, or_

from app.core.text import LIKE_ESCAPE, contains_pattern
from app.features.admin.models import AdminSettingsModel
from app.features.artists.models import ArtistModel
from app.features.history.models import ListeningHistoryModel
from app.features.songs.models import SongModel
from app.features.users.models import UserModel

if TYPE_CHECKING:
    from datetime import datetime

    from sqlalchemy.orm import Session
    from sqlalchemy.sql.elements import ColumnElement


class AdminRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    # -- dashboard ---------------------------------------------------------
    def _count(self, model: type[Any], *criteria: ColumnElement[bool]) -> int:
        query = self.db.query(func.count(model.id))
        if criteria:
            query = query.filter(*criteria)
        return int(query.scalar() or 0)

    def dashboard_counts(self, *, plays_since: datetime) -> dict[str, int]:
        return {
            "artists_total": self._count(ArtistModel),
            "artists_published": self._count(
                ArtistModel, ArtistModel.is_published.is_(True)
            ),
            "artists_hidden": self._count(
                ArtistModel, ArtistModel.is_published.is_(False)
            ),
            "artists_featured": self._count(
                ArtistModel, ArtistModel.is_featured.is_(True)
            ),
            "songs_total": self._count(SongModel),
            "songs_published": self._count(SongModel, SongModel.is_published.is_(True)),
            "songs_hidden": self._count(SongModel, SongModel.is_published.is_(False)),
            "songs_featured": self._count(SongModel, SongModel.is_featured.is_(True)),
            "users_total": self._count(UserModel),
            "active_users": self._count(UserModel, UserModel.is_active.is_(True)),
            "total_plays": self._count(ListeningHistoryModel),
            "plays_last_30_days": self._count(
                ListeningHistoryModel, ListeningHistoryModel.played_at >= plays_since
            ),
        }

    # -- songs -------------------------------------------------------------
    def get_song(self, song_id: str) -> SongModel | None:
        return self.db.query(SongModel).filter(SongModel.id == song_id).first()

    def song_exists(self, song_id: str) -> bool:
        return (
            self.db.query(SongModel.id).filter(SongModel.id == song_id).first()
            is not None
        )

    def list_songs(
        self,
        *,
        search: str | None,
        published: bool | None,
        offset: int,
        limit: int,
    ) -> tuple[int, list[SongModel]]:
        query = self.db.query(SongModel)
        if search:
            pattern = contains_pattern(search)
            query = query.filter(
                or_(
                    SongModel.title.ilike(pattern, escape=LIKE_ESCAPE),
                    SongModel.uploader.ilike(pattern, escape=LIKE_ESCAPE),
                )
            )
        if published is not None:
            query = query.filter(SongModel.is_published.is_(published))
        total = query.count()
        items = (
            query.order_by(SongModel.created_at.desc())
            .offset(offset)
            .limit(limit)
            .all()
        )
        return total, items

    # -- users -------------------------------------------------------------
    def get_user(self, user_id: str) -> UserModel | None:
        return self.db.query(UserModel).filter(UserModel.id == user_id).first()

    def list_users(
        self, *, search: str | None, offset: int, limit: int
    ) -> tuple[int, list[UserModel]]:
        query = self.db.query(UserModel)
        if search:
            pattern = contains_pattern(search)
            query = query.filter(
                or_(
                    UserModel.email.ilike(pattern, escape=LIKE_ESCAPE),
                    UserModel.username.ilike(pattern, escape=LIKE_ESCAPE),
                    UserModel.display_name.ilike(pattern, escape=LIKE_ESCAPE),
                )
            )
        total = query.count()
        users = (
            query.order_by(UserModel.created_at.desc())
            .offset(offset)
            .limit(limit)
            .all()
        )
        return total, users

    # -- settings ----------------------------------------------------------
    def get_settings_row(self, row_id: str) -> AdminSettingsModel | None:
        return (
            self.db.query(AdminSettingsModel)
            .filter(AdminSettingsModel.id == row_id)
            .first()
        )

    def add(self, row: object) -> None:
        self.db.add(row)

    def delete(self, row: object) -> None:
        self.db.delete(row)
