"""Playlist library: listing, detail, CRUD, following and display preferences.

Song membership lives in :mod:`app.features.playlists.songs`, collaboration in
:mod:`app.features.playlists.collaborators` and YouTube import in
:mod:`app.features.playlists.importer`.
"""

from __future__ import annotations

from typing import TYPE_CHECKING

from app.core.exceptions import BadRequestError
from app.core.messages import Messages
from app.core.pagination import page_offset
from app.features.playlists import serializers
from app.features.playlists.access import (
    PlaylistNotFoundError,
    ensure_can_view,
    ensure_owner,
)
from app.features.playlists.models import (
    PlaylistModel,
    PlaylistPreferencesModel,
    PlaylistVisibility,
)
from app.features.playlists.repository import PlaylistRepository
from app.features.playlists.schemas import (
    CollectionSort,
    FollowState,
    MessageResponse,
    PlaylistCreated,
    PlaylistDetail,
    PlaylistOption,
    PlaylistPreferences,
    PlaylistSummary,
    PlaylistUpdated,
)

if TYPE_CHECKING:
    from sqlalchemy.orm import Session

    from app.features.playlists.schemas import (
        PlaylistCollectionSortUpdate,
        PlaylistPreferencesUpdate,
        PlaylistUpdate,
    )
    from app.features.users.models import UserModel

DEFAULT_COLLECTION_SORT = {"sort_by": "created_at", "order": "desc"}


class PlaylistService:
    """Read and manage playlists as a given user."""

    def __init__(
        self, db: Session, *, repository: PlaylistRepository | None = None
    ) -> None:
        self.db = db
        self.playlists = repository or PlaylistRepository(db)

    def get_or_404(self, playlist_id: str) -> PlaylistModel:
        playlist = self.playlists.get(playlist_id)
        if playlist is None:
            raise PlaylistNotFoundError
        return playlist

    # -- listing ------------------------------------------------------------
    def get_all_playlists(
        self,
        user: UserModel,
        *,
        sort_by: str = "created_at",
        order: str = "desc",
        search: str | None = None,
        membership: str = "all",
    ) -> list[PlaylistSummary]:
        """Playlists owned by or shared with the current user."""
        playlists = self.playlists.list_for_member(
            user.id, membership=membership, sort_by=sort_by, order=order, search=search
        )
        return [serializers.summary(p, current_user_id=user.id) for p in playlists]

    def get_discover_playlists(
        self, user: UserModel, *, limit: int = 50, search: str | None = None
    ) -> list[PlaylistSummary]:
        """Public playlists from other users ordered by popularity."""
        playlists = self.playlists.list_discover(user.id, limit=limit, search=search)
        return [serializers.summary(p, current_user_id=user.id) for p in playlists]

    def get_following_playlists(
        self, user: UserModel, *, search: str | None = None
    ) -> list[PlaylistSummary]:
        playlists = self.playlists.list_following(user.id, search=search)
        return [serializers.summary(p, current_user_id=user.id) for p in playlists]

    def get_playlist_options(self, user: UserModel) -> list[PlaylistOption]:
        """Lightweight id + name pairs for pickers (no song payload)."""
        return [
            PlaylistOption(id=p.id, name=p.name)
            for p in self.playlists.list_options(user.id)
        ]

    def get_playlist_by_id(
        self,
        playlist_id: str,
        user: UserModel | None,
        *,
        search_query: str | None = None,
        sort_by: str = "created_at",
        order: str = "desc",
        page: int = 1,
        page_size: int = 50,
    ) -> PlaylistDetail:
        """A playlist with one page of (optionally filtered/sorted) songs."""
        playlist = self.get_or_404(playlist_id)
        ensure_can_view(playlist, user)

        total, songs = self.playlists.songs_page(
            playlist_id,
            search=search_query,
            sort_by=sort_by,
            order=order,
            offset=page_offset(page, page_size),
            limit=page_size,
        )
        total_songs, total_duration = self.playlists.song_totals(playlist_id)
        return serializers.detail(
            playlist,
            current_user_id=user.id if user else None,
            songs=songs,
            total=total,
            total_songs=total_songs,
            total_duration=total_duration,
        )

    # -- CRUD ---------------------------------------------------------------
    def create_playlist(
        self,
        *,
        user: UserModel,
        name: str,
        description: str | None = None,
        visibility: PlaylistVisibility = PlaylistVisibility.PRIVATE,
    ) -> PlaylistCreated:
        """Idempotent per user: returns the existing playlist if the name matches."""
        existing = self.playlists.get_owned_by_name(user.id, name)
        if existing is not None:
            return PlaylistCreated(
                message="Playlist already exists", id=existing.id, name=existing.name
            )

        playlist = PlaylistModel(
            name=name, user_id=user.id, description=description, visibility=visibility
        )
        self.playlists.add(playlist)
        self.db.commit()
        self.db.refresh(playlist)
        return PlaylistCreated(
            message="Playlist created", id=playlist.id, name=playlist.name
        )

    def update_playlist(
        self, *, playlist_id: str, user: UserModel, data: PlaylistUpdate
    ) -> PlaylistUpdated:
        """Update name/description/visibility/collaboration. Owner or admin only."""
        playlist = self.get_or_404(playlist_id)
        ensure_owner(playlist, user)

        if data.name is not None:
            clash = self.playlists.get_owned_by_name(user.id, data.name)
            if clash is not None and clash.id != playlist_id:
                raise BadRequestError(Messages.PLAYLIST_NAME_ALREADY_EXISTS)
            playlist.name = data.name
        if data.description is not None:
            playlist.description = data.description
        if data.visibility is not None:
            playlist.visibility = data.visibility
        if data.is_collaborative is not None:
            playlist.is_collaborative = data.is_collaborative

        self.db.commit()
        return PlaylistUpdated(
            message="Playlist updated",
            id=playlist.id,
            name=playlist.name,
            visibility=playlist.visibility,
            description=playlist.description,
            is_collaborative=playlist.is_collaborative,
        )

    def delete_playlist(self, *, playlist_id: str, user: UserModel) -> MessageResponse:
        playlist = self.get_or_404(playlist_id)
        ensure_owner(playlist, user)
        self.playlists.delete(playlist)
        self.db.commit()
        return MessageResponse(message="Playlist deleted")

    # -- following ----------------------------------------------------------
    def toggle_follow(self, *, playlist_id: str, user: UserModel) -> FollowState:
        """Follow or unfollow a playlist; returns the new state."""
        playlist = self.get_or_404(playlist_id)
        ensure_can_view(playlist, user)
        if playlist.user_id == user.id:
            raise BadRequestError(Messages.CANNOT_FOLLOW_OWN_PLAYLIST)

        is_following = user in playlist.followers
        if is_following:
            playlist.followers.remove(user)
            playlist.follower_count = max(0, (playlist.follower_count or 0) - 1)
        else:
            playlist.followers.append(user)
            playlist.follower_count = (playlist.follower_count or 0) + 1

        self.db.commit()
        return FollowState(
            is_following=not is_following, follower_count=playlist.follower_count
        )

    # -- preferences --------------------------------------------------------
    def get_playlist_preferences(
        self, *, playlist_id: str, user: UserModel
    ) -> PlaylistPreferences:
        playlist = self.get_or_404(playlist_id)
        ensure_can_view(playlist, user)
        return _preferences_out(self.playlists.get_preferences(user.id, playlist_id))

    def update_playlist_preferences(
        self, *, playlist_id: str, user: UserModel, data: PlaylistPreferencesUpdate
    ) -> PlaylistPreferences:
        playlist = self.get_or_404(playlist_id)
        ensure_can_view(playlist, user)
        preferences = self.playlists.get_preferences(user.id, playlist_id)
        if preferences is None:
            preferences = PlaylistPreferencesModel(
                user_id=user.id, playlist_id=playlist_id
            )
            self.playlists.add_preferences(preferences)
        for field, value in data.model_dump(exclude_unset=True).items():
            if value is not None:
                setattr(preferences, field, value)
        self.db.commit()
        self.db.refresh(preferences)
        return _preferences_out(preferences)

    def get_collection_sort(self, user: UserModel) -> CollectionSort:
        return CollectionSort.model_validate(
            user.playlist_collection_sort or DEFAULT_COLLECTION_SORT
        )

    def update_collection_sort(
        self, user: UserModel, data: PlaylistCollectionSortUpdate
    ) -> CollectionSort:
        user.playlist_collection_sort = data.model_dump()
        self.playlists.save_user(user)
        self.db.commit()
        return CollectionSort.model_validate(user.playlist_collection_sort)


def _preferences_out(
    preferences: PlaylistPreferencesModel | None,
) -> PlaylistPreferences:
    if preferences is None:
        return PlaylistPreferences(
            sort_by="position", sort_order="asc", is_paginated=True, view_mode="grid"
        )
    return PlaylistPreferences(
        sort_by=preferences.sort_by,
        sort_order=preferences.sort_order,
        is_paginated=preferences.is_paginated,
        view_mode=preferences.view_mode,
    )
