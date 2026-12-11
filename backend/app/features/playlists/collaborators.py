"""Playlist collaboration: toggling it on and managing collaborators."""

from __future__ import annotations

from typing import TYPE_CHECKING

from app.core.config import resolve_avatar_url
from app.core.exceptions import BadRequestError, ForbiddenError, NotFoundError
from app.core.messages import Messages
from app.features.playlists.access import (
    PlaylistNotFoundError,
    ensure_can_view,
    ensure_owner,
    is_editor,
    is_owner,
)
from app.features.playlists.models import PlaylistCollaboratorModel
from app.features.playlists.repository import PlaylistRepository
from app.features.playlists.schemas import (
    CollaborativeState,
    CollaboratorChanged,
    CollaboratorOut,
    MessageResponse,
)

if TYPE_CHECKING:
    from sqlalchemy.orm import Session

    from app.features.playlists.models import PlaylistModel
    from app.features.users.models import UserModel


class PlaylistCollaboratorService:
    def __init__(
        self, db: Session, *, repository: PlaylistRepository | None = None
    ) -> None:
        self.db = db
        self.playlists = repository or PlaylistRepository(db)

    def _get_or_404(self, playlist_id: str) -> PlaylistModel:
        playlist = self.playlists.get(playlist_id)
        if playlist is None:
            raise PlaylistNotFoundError
        return playlist

    def toggle_collaborative(
        self, *, playlist_id: str, user: UserModel
    ) -> CollaborativeState:
        """Enable or disable collaboration. Owner or admin only."""
        playlist = self._get_or_404(playlist_id)
        ensure_owner(playlist, user)
        playlist.is_collaborative = not playlist.is_collaborative
        self.db.commit()
        return CollaborativeState(is_collaborative=playlist.is_collaborative)

    def get_collaborators(
        self, *, playlist_id: str, user: UserModel
    ) -> list[CollaboratorOut]:
        """Visible to the owner, admins and editor collaborators."""
        playlist = self._get_or_404(playlist_id)
        ensure_can_view(playlist, user)
        if not (is_owner(playlist, user) or is_editor(playlist, user)):
            raise ForbiddenError(Messages.COLLABORATORS_NOT_VIEWABLE)

        return [
            CollaboratorOut(
                user_id=collab.user_id,
                role=collab.role,
                username=collab.user.username if collab.user else None,
                display_name=collab.user.display_name if collab.user else None,
                avatar_url=resolve_avatar_url(collab.user.avatar_url)
                if collab.user
                else None,
            )
            for collab in playlist.collaborators
        ]

    def add_collaborator(
        self, *, playlist_id: str, user_id: str, role: str, user: UserModel
    ) -> CollaboratorChanged:
        """Add (or change the role of) a collaborator. Owner or admin only."""
        playlist = self._get_or_404(playlist_id)
        ensure_owner(playlist, user)

        if user_id == playlist.user_id:
            raise BadRequestError(Messages.OWNER_ALREADY_COLLABORATOR)
        if self.playlists.get_user(user_id) is None:
            raise NotFoundError(Messages.USER_NOT_FOUND)

        existing = self.playlists.get_collaborator(playlist_id, user_id)
        if existing is not None:
            existing.role = role
            self.db.commit()
            return CollaboratorChanged(
                message="Collaborator updated", user_id=user_id, role=role
            )

        self.playlists.add_collaborator(
            PlaylistCollaboratorModel(
                playlist_id=playlist_id, user_id=user_id, role=role
            )
        )
        self.db.commit()
        return CollaboratorChanged(
            message="Collaborator added", user_id=user_id, role=role
        )

    def remove_collaborator(
        self, *, playlist_id: str, user_id: str, user: UserModel
    ) -> MessageResponse:
        playlist = self._get_or_404(playlist_id)
        ensure_owner(playlist, user)

        collaborator = self.playlists.get_collaborator(playlist_id, user_id)
        if collaborator is None:
            raise NotFoundError(Messages.COLLABORATOR_NOT_FOUND)
        self.playlists.delete_collaborator(collaborator)
        self.db.commit()
        return MessageResponse(message="Collaborator removed")
