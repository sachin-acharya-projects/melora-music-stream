"""Artist persistence: the only place artist queries run."""

from __future__ import annotations

from typing import TYPE_CHECKING, Any, Literal

from sqlalchemy import asc, desc, func, or_

from app.core.config import settings
from app.core.text import LIKE_ESCAPE, contains_pattern
from app.db.associations import song_artist, user_artist_follows
from app.features.artists.models import ArtistIdentityModel, ArtistModel
from app.features.history.models import ListeningHistoryModel
from app.features.songs.models import SongModel
from app.features.users.models import UserModel

if TYPE_CHECKING:
    from collections.abc import Iterable

    from sqlalchemy.orm import Query, Session
    from sqlalchemy.sql.elements import ColumnElement, UnaryExpression

ArtistSource = Literal["youtube", "platform"]
FeaturedOrder = Literal["popular", "most_followed", "recent"]

_SORT_COLUMNS = {
    "name": ArtistModel.name,
    "follower_count": ArtistModel.follower_count,
    "monthly_listeners": ArtistModel.monthly_listeners,
    "created_at": ArtistModel.created_at,
}


def _youtube_channel_id_col() -> Any:  # noqa: ANN401 - SQLAlchemy JSON accessor
    return ArtistModel.external_ids["youtube_channel_id"].as_string()


class ArtistRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    # -- single-row lookups ------------------------------------------------
    def get(self, artist_id: str) -> ArtistModel | None:
        return self.db.query(ArtistModel).filter(ArtistModel.id == artist_id).first()

    def get_by_slug(self, slug: str) -> ArtistModel | None:
        return self.db.query(ArtistModel).filter(ArtistModel.slug == slug).first()

    def get_by_name_ci(self, name: str) -> ArtistModel | None:
        return (
            self.db.query(ArtistModel)
            .filter(func.lower(ArtistModel.name) == name.lower())
            .first()
        )

    def get_by_youtube_channel_id(self, channel_id: str) -> ArtistModel | None:
        return (
            self.db.query(ArtistModel)
            .filter(_youtube_channel_id_col() == channel_id)
            .first()
        )

    def slug_exists(self, slug: str) -> bool:
        return (
            self.db.query(ArtistModel.id).filter(ArtistModel.slug == slug).first()
            is not None
        )

    def name_exists_ci(self, name: str) -> bool:
        count = (
            self.db.query(func.count(ArtistModel.id))
            .filter(func.lower(ArtistModel.name) == name.lower())
            .scalar()
        )
        return bool(count)

    def add(self, artist: ArtistModel) -> None:
        self.db.add(artist)

    def delete(self, artist: ArtistModel) -> None:
        self.db.delete(artist)

    # -- uploader / play-count helpers --------------------------------------
    def count_user_plays_of_uploader(self, user_id: str, uploader: str) -> int:
        plays = (
            self.db.query(func.count(ListeningHistoryModel.id))
            .join(SongModel, ListeningHistoryModel.song_id == SongModel.id)
            .filter(
                ListeningHistoryModel.user_id == user_id,
                func.lower(SongModel.uploader) == uploader.lower(),
            )
            .scalar()
        )
        return int(plays or 0)

    def songs_by_uploader(self, uploader: str) -> list[SongModel]:
        return (
            self.db.query(SongModel)
            .filter(func.lower(SongModel.uploader) == uploader.lower())
            .all()
        )

    def history_for_songs(
        self, user_id: str, song_ids: Iterable[str]
    ) -> list[ListeningHistoryModel]:
        """The user's plays of ``song_ids``, newest first."""
        return (
            self.db.query(ListeningHistoryModel)
            .filter(
                ListeningHistoryModel.user_id == user_id,
                ListeningHistoryModel.song_id.in_(list(song_ids)),
            )
            .order_by(ListeningHistoryModel.played_at.desc())
            .all()
        )

    # -- filters -------------------------------------------------------------
    def _registered_filter(self, user_id: str) -> ColumnElement[bool]:
        """SQL predicate for artists registered to a user.

        Registered means the user has played the artist's songs at least
        :data:`settings.ARTIST_REGISTRATION_THRESHOLD` times, has explicitly
        followed the artist, or imported the artist from YouTube.
        """
        threshold_artist_ids = (
            self.db.query(song_artist.c.artist_id)
            .join(
                ListeningHistoryModel,
                ListeningHistoryModel.song_id == song_artist.c.song_id,
            )
            .filter(ListeningHistoryModel.user_id == user_id)
            .group_by(song_artist.c.artist_id)
            .having(
                func.count(ListeningHistoryModel.id)
                >= settings.ARTIST_REGISTRATION_THRESHOLD
            )
            .subquery()
        )
        followed_artist_ids = (
            self.db.query(user_artist_follows.c.artist_id)
            .filter(user_artist_follows.c.user_id == user_id)
            .subquery()
        )
        return or_(
            ArtistModel.id.in_(self.db.query(threshold_artist_ids.c.artist_id)),
            ArtistModel.id.in_(self.db.query(followed_artist_ids.c.artist_id)),
            _youtube_channel_id_col().isnot(None),
        )

    @staticmethod
    def _apply_source(query: Query[ArtistModel], source: str | None) -> Query[Any]:
        if source == "youtube":
            return query.filter(_youtube_channel_id_col().isnot(None))
        if source == "platform":
            return query.filter(_youtube_channel_id_col().is_(None))
        return query

    @staticmethod
    def _apply_search(query: Query[ArtistModel], search: str | None) -> Query[Any]:
        if search:
            return query.filter(
                ArtistModel.name.ilike(contains_pattern(search), escape=LIKE_ESCAPE)
            )
        return query

    @staticmethod
    def _page(
        query: Query[ArtistModel],
        *,
        sort_by: str,
        order: str,
        offset: int,
        limit: int,
        default_sort: str,
    ) -> tuple[int, list[ArtistModel]]:
        sort_col = _SORT_COLUMNS.get(sort_by, _SORT_COLUMNS[default_sort])
        order_func = asc if order == "asc" else desc
        total = query.count()
        items = query.order_by(order_func(sort_col)).offset(offset).limit(limit).all()
        return total, items

    # -- listings ------------------------------------------------------------
    def list_registered(
        self,
        user_id: str,
        *,
        search: str | None,
        source: str | None,
        sort_by: str,
        order: str,
        offset: int,
        limit: int,
    ) -> tuple[int, list[ArtistModel]]:
        """Published artists registered to the user, one page plus the total."""
        query = self.db.query(ArtistModel).filter(
            self._registered_filter(user_id), ArtistModel.is_published.is_(True)
        )
        query = self._apply_search(self._apply_source(query, source), search)
        return self._page(
            query,
            sort_by=sort_by,
            order=order,
            offset=offset,
            limit=limit,
            default_sort="follower_count",
        )

    def list_all(
        self,
        *,
        search: str | None,
        source: str | None,
        published: bool | None,
        sort_by: str,
        order: str,
        offset: int,
        limit: int,
    ) -> tuple[int, list[ArtistModel]]:
        """Every artist (admin view), including hidden ones."""
        query = self._apply_search(
            self._apply_source(self.db.query(ArtistModel), source), search
        )
        if published is not None:
            query = query.filter(ArtistModel.is_published.is_(published))
        return self._page(
            query,
            sort_by=sort_by,
            order=order,
            offset=offset,
            limit=limit,
            default_sort="created_at",
        )

    def published_by_names(
        self, names: Iterable[str], *, source: str | None = None
    ) -> list[ArtistModel]:
        """Published artists whose name matches one of ``names`` (any case)."""
        query = self.db.query(ArtistModel).filter(
            func.lower(ArtistModel.name).in_([name.lower() for name in names]),
            ArtistModel.is_published.is_(True),
        )
        return list(self._apply_source(query, source).all())

    def followed_by(
        self, user_id: str, *, search: str | None, source: str | None
    ) -> list[ArtistModel]:
        query = (
            self.db.query(ArtistModel)
            .join(ArtistModel.followers)
            .filter(UserModel.id == user_id, ArtistModel.is_published.is_(True))
        )
        query = self._apply_search(self._apply_source(query, source), search)
        return list(query.all())

    def featured_registered(
        self, user_id: str, *, order: FeaturedOrder, limit: int
    ) -> list[ArtistModel]:
        """Registered, published artists for one Browse carousel section."""
        order_by: UnaryExpression[Any]
        if order == "popular":
            order_by = ArtistModel.monthly_listeners.desc().nulls_last()
        elif order == "most_followed":
            order_by = ArtistModel.follower_count.desc()
        else:
            order_by = ArtistModel.created_at.desc()
        return (
            self.db.query(ArtistModel)
            .filter(
                self._registered_filter(user_id), ArtistModel.is_published.is_(True)
            )
            .order_by(order_by, ArtistModel.id)
            .limit(limit)
            .all()
        )

    def published(self) -> list[ArtistModel]:
        return (
            self.db.query(ArtistModel).filter(ArtistModel.is_published.is_(True)).all()
        )

    def all_names(self) -> list[str]:
        return [name for (name,) in self.db.query(ArtistModel.name).all() if name]

    def imported_channel_ids(self, channel_ids: Iterable[str]) -> set[str]:
        """The subset of ``channel_ids`` already imported as artists."""
        column = _youtube_channel_id_col()
        rows = self.db.query(column).filter(column.in_(list(channel_ids))).all()
        return {channel_id for (channel_id,) in rows if channel_id}

    def played_artist_ids(self, user_id: str) -> set[str]:
        rows = (
            self.db.query(song_artist.c.artist_id)
            .join(
                ListeningHistoryModel,
                ListeningHistoryModel.song_id == song_artist.c.song_id,
            )
            .filter(ListeningHistoryModel.user_id == user_id)
            .distinct()
            .all()
        )
        return {row[0] for row in rows}

    def followed_artist_ids(self, user_id: str) -> set[str]:
        rows = (
            self.db.query(user_artist_follows.c.artist_id)
            .filter(user_artist_follows.c.user_id == user_id)
            .all()
        )
        return {row[0] for row in rows}

    # -- identities ----------------------------------------------------------
    def get_identity(
        self, provider: str, external_id: str
    ) -> ArtistIdentityModel | None:
        return (
            self.db.query(ArtistIdentityModel)
            .filter(
                ArtistIdentityModel.provider == provider,
                ArtistIdentityModel.external_id == external_id,
            )
            .first()
        )

    def insert_identity_savepoint(self, identity: ArtistIdentityModel) -> None:
        """Insert ``identity`` inside a SAVEPOINT.

        A unique-constraint failure (``IntegrityError``) only rolls back this
        insert, not the caller's surrounding transaction.
        """
        with self.db.begin_nested():
            self.db.add(identity)
            self.db.flush()
