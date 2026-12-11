"""Revocable, token-based share links for playlists."""

from __future__ import annotations

import secrets
from typing import TYPE_CHECKING

from app.core.exceptions import NotFoundError
from app.core.messages import Messages
from app.features.playlist_sharing.models import PlaylistShareModel
from app.features.playlist_sharing.repository import PlaylistShareRepository
from app.features.playlists import serializers
from app.features.playlists.access import PlaylistNotFoundError, ensure_owner
from app.features.playlists.repository import PlaylistRepository
from app.features.playlists.schemas import MessageResponse, SharedPlaylist

if TYPE_CHECKING:
    from sqlalchemy.orm import Session

    from app.features.playlists.models import PlaylistModel
    from app.features.users.models import UserModel


class ShareLinkNotFoundError(NotFoundError):
    default_detail = Messages.PLAYLIST_NOT_FOUND_OR_LINK_REVOKED


class PlaylistShareService:
    """Create, revoke and resolve playlist share links."""

    def __init__(
        self,
        db: Session,
        *,
        repository: PlaylistShareRepository | None = None,
        playlists: PlaylistRepository | None = None,
    ) -> None:
        self.db = db
        self.shares = repository or PlaylistShareRepository(db)
        self.playlists = playlists or PlaylistRepository(db)

    def _owned_playlist(self, playlist_id: str, user: UserModel) -> PlaylistModel:
        playlist = self.playlists.get(playlist_id)
        if playlist is None:
            raise PlaylistNotFoundError
        ensure_owner(playlist, user)
        return playlist

    def create_share_link(self, *, playlist_id: str, user: UserModel) -> str:
        """Return the playlist's share token, creating one if needed.

        Only playlists with an explicit, revocable token are reachable via the
        public share endpoint. Owner or admin only.
        """
        playlist = self._owned_playlist(playlist_id, user)
        if playlist.share is not None:
            return playlist.share.token

        share = PlaylistShareModel(
            playlist_id=playlist.id, token=secrets.token_urlsafe(16)
        )
        self.shares.add(share)
        self.db.commit()
        self.db.refresh(share)
        return share.token

    def revoke_share_link(
        self, *, playlist_id: str, user: UserModel
    ) -> MessageResponse:
        """Revoke every share token of a playlist. Owner or admin. Idempotent."""
        self._owned_playlist(playlist_id, user)
        for share in self.shares.list_for_playlist(playlist_id):
            self.shares.delete(share)
        self.db.commit()
        return MessageResponse(message="Share link revoked")

    def get_shared_playlist(self, token: str) -> SharedPlaylist:
        share = self.shares.get_by_token(token)
        if share is None:
            raise ShareLinkNotFoundError
        playlist = self.playlists.get(share.playlist_id)
        if playlist is None:
            raise ShareLinkNotFoundError

        return SharedPlaylist(
            id=playlist.id,
            name=playlist.name,
            created_at=playlist.created_at.isoformat()
            if playlist.created_at is not None
            else None,
            songs=[
                serializers.song_out(song)
                for song in self.playlists.ordered_songs(playlist.id)
            ],
        )
