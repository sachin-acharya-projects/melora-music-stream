"""Playlist persistence: the only place playlist queries run."""

from __future__ import annotations

from typing import TYPE_CHECKING, Any

from sqlalchemy import asc, case, desc, func, select, update
from sqlalchemy.orm import selectinload

from app.core.text import LIKE_ESCAPE, contains_pattern
from app.db.associations import playlist_song
from app.features.playlists.models import (
    PlaylistCollaboratorModel,
    PlaylistModel,
    PlaylistPreferencesModel,
    PlaylistVisibility,
)
from app.features.songs.models import SongModel
from app.features.users.models import UserModel

if TYPE_CHECKING:
    from sqlalchemy.orm import Query, Session

PLAYLIST_SORT_COLUMNS = {
    "name": PlaylistModel.name,
    "created_at": PlaylistModel.created_at,
}

SONG_SORT_COLUMNS = {
    "title": SongModel.title,
    "uploader": SongModel.uploader,
    "duration": SongModel.duration,
    "created_at": SongModel.created_at,
}


def _search_by_name(query: Query[Any], search: str | None) -> Query[Any]:
    """Filter a playlist query by name (wildcards in ``search`` match literally)."""
    if search:
        query = query.filter(
            PlaylistModel.name.ilike(contains_pattern(search), escape=LIKE_ESCAPE)
        )
    return query


class PlaylistRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    # -- playlists ----------------------------------------------------------
    def get(self, playlist_id: str) -> PlaylistModel | None:
        return (
            self.db.query(PlaylistModel).filter(PlaylistModel.id == playlist_id).first()
        )

    def get_by_name(self, name: str) -> PlaylistModel | None:
        return self.db.query(PlaylistModel).filter(PlaylistModel.name == name).first()

    def get_owned_by_name(self, user_id: str, name: str) -> PlaylistModel | None:
        return (
            self.db.query(PlaylistModel)
            .filter(PlaylistModel.user_id == user_id, PlaylistModel.name == name)
            .first()
        )

    def add(self, playlist: PlaylistModel) -> None:
        self.db.add(playlist)

    def delete(self, playlist: PlaylistModel) -> None:
        self.db.delete(playlist)

    def list_for_member(
        self,
        user_id: str,
        *,
        membership: str,
        sort_by: str,
        order: str,
        search: str | None,
    ) -> list[PlaylistModel]:
        """Playlists the user owns and/or collaborates on."""
        sort_col = PLAYLIST_SORT_COLUMNS.get(sort_by, PlaylistModel.created_at)
        order_func = asc if order == "asc" else desc

        query = self.db.query(PlaylistModel).options(selectinload(PlaylistModel.songs))
        owned = PlaylistModel.user_id == user_id
        collaborating = PlaylistModel.collaborators.any(
            PlaylistCollaboratorModel.user_id == user_id
        )
        if membership == "owned":
            query = query.filter(owned)
        elif membership == "collaborating":
            query = query.filter(collaborating)
        else:
            query = query.filter(owned | collaborating)
        query = _search_by_name(query, search)
        return query.order_by(order_func(sort_col), PlaylistModel.id).all()

    def list_discover(
        self, user_id: str, *, limit: int, search: str | None
    ) -> list[PlaylistModel]:
        """Public playlists of other users, unfollowed first, then by popularity."""
        query = (
            self.db.query(PlaylistModel)
            .options(selectinload(PlaylistModel.songs))
            .filter(
                PlaylistModel.visibility == PlaylistVisibility.PUBLIC,
                PlaylistModel.user_id != user_id,
            )
        )
        query = _search_by_name(query, search)
        followed_priority = case(
            (PlaylistModel.followers.any(UserModel.id == user_id), 1),
            else_=0,
        )
        return (
            query.order_by(
                followed_priority.asc(),
                PlaylistModel.follower_count.desc(),
                PlaylistModel.id,
            )
            .limit(limit)
            .all()
        )

    def list_following(
        self, user_id: str, *, search: str | None
    ) -> list[PlaylistModel]:
        query = (
            self.db.query(PlaylistModel)
            .join(PlaylistModel.followers)
            .options(selectinload(PlaylistModel.songs))
            .filter(UserModel.id == user_id)
        )
        query = _search_by_name(query, search)
        return query.order_by(PlaylistModel.created_at.desc(), PlaylistModel.id).all()

    def list_options(self, user_id: str) -> list[PlaylistModel]:
        """Owned or public playlists, by name."""
        return (
            self.db.query(PlaylistModel)
            .filter(
                (PlaylistModel.user_id == user_id)
                | (PlaylistModel.visibility == PlaylistVisibility.PUBLIC)
            )
            .order_by(PlaylistModel.name.asc(), PlaylistModel.id)
            .all()
        )

    # -- songs --------------------------------------------------------------
    def _songs_of(self, playlist_id: str) -> Query[SongModel]:
        return (
            self.db.query(SongModel)
            .join(playlist_song, playlist_song.c.song_id == SongModel.id)
            .filter(playlist_song.c.playlist_id == playlist_id)
        )

    def songs_page(
        self,
        playlist_id: str,
        *,
        search: str | None,
        sort_by: str,
        order: str,
        offset: int,
        limit: int,
    ) -> tuple[int, list[SongModel]]:
        """``(matching total, page of songs)`` for a playlist."""
        query = self._songs_of(playlist_id)
        if search:
            pattern = contains_pattern(search)
            query = query.filter(
                SongModel.title.ilike(pattern, escape=LIKE_ESCAPE)
                | SongModel.uploader.ilike(pattern, escape=LIKE_ESCAPE)
            )
        total = query.count()
        order_func = asc if order == "asc" else desc
        if sort_by == "position":
            query = query.order_by(order_func(playlist_song.c.position))
        else:
            sort_col = SONG_SORT_COLUMNS.get(sort_by, SongModel.created_at)
            query = query.order_by(order_func(sort_col))
        return total, query.offset(offset).limit(limit).all()

    def song_totals(self, playlist_id: str) -> tuple[int, int]:
        """``(song count, summed duration)`` across the whole playlist."""
        query = self._songs_of(playlist_id)
        count = query.count()
        duration = query.with_entities(
            func.coalesce(func.sum(SongModel.duration), 0)
        ).scalar()
        return count, int(duration or 0)

    def ordered_songs(self, playlist_id: str) -> list[SongModel]:
        return self._songs_of(playlist_id).order_by(playlist_song.c.position).all()

    def get_song(self, song_id: str) -> SongModel | None:
        return self.db.query(SongModel).filter(SongModel.id == song_id).first()

    def songs_by_ids(self, song_ids: list[str]) -> list[SongModel]:
        return self.db.query(SongModel).filter(SongModel.id.in_(song_ids)).all()

    def add_song(self, song: SongModel) -> None:
        self.db.add(song)

    def max_position(self, playlist_id: str) -> int | None:
        position: int | None = self.db.scalar(
            select(func.max(playlist_song.c.position)).where(
                playlist_song.c.playlist_id == playlist_id
            )
        )
        return position

    def set_position(self, playlist_id: str, song_id: str, position: int) -> None:
        self.db.execute(
            update(playlist_song)
            .where(
                playlist_song.c.playlist_id == playlist_id,
                playlist_song.c.song_id == song_id,
            )
            .values(position=position)
        )

    # -- collaborators ------------------------------------------------------
    def get_collaborator(
        self, playlist_id: str, user_id: str
    ) -> PlaylistCollaboratorModel | None:
        return (
            self.db.query(PlaylistCollaboratorModel)
            .filter(
                PlaylistCollaboratorModel.playlist_id == playlist_id,
                PlaylistCollaboratorModel.user_id == user_id,
            )
            .first()
        )

    def add_collaborator(self, collaborator: PlaylistCollaboratorModel) -> None:
        self.db.add(collaborator)

    def delete_collaborator(self, collaborator: PlaylistCollaboratorModel) -> None:
        self.db.delete(collaborator)

    def get_user(self, user_id: str) -> UserModel | None:
        return self.db.query(UserModel).filter(UserModel.id == user_id).first()

    # -- preferences --------------------------------------------------------
    def get_preferences(
        self, user_id: str, playlist_id: str
    ) -> PlaylistPreferencesModel | None:
        return (
            self.db.query(PlaylistPreferencesModel)
            .filter_by(user_id=user_id, playlist_id=playlist_id)
            .first()
        )

    def add_preferences(self, preferences: PlaylistPreferencesModel) -> None:
        self.db.add(preferences)

    def save_user(self, user: UserModel) -> None:
        self.db.add(user)
