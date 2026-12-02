"""Playlist permission rules and the domain errors they raise.

Pure functions over already-loaded models: no queries run here.
"""

from __future__ import annotations

from typing import TYPE_CHECKING

from app.core.exceptions import ForbiddenError, NotFoundError
from app.core.messages import Messages
from app.features.playlists.models import CollaboratorRole, PlaylistVisibility

if TYPE_CHECKING:
    from app.features.playlists.models import PlaylistModel
    from app.features.users.models import UserModel


class PlaylistNotFoundError(NotFoundError):
    default_detail = Messages.PLAYLIST_NOT_FOUND


class PlaylistPermissionError(ForbiddenError):
    default_detail = Messages.NO_PERMISSION_TO_MODIFY_PLAYLIST


def is_owner(playlist: PlaylistModel, user: UserModel) -> bool:
    """Owner of the playlist, or an admin."""
    if user.role == "admin":
        return True
    return playlist.user_id is not None and playlist.user_id == user.id


def is_editor(playlist: PlaylistModel, user: UserModel) -> bool:
    """Editor collaborator on a collaborative playlist."""
    if not playlist.is_collaborative:
        return False
    return any(
        c.user_id == user.id and c.role == CollaboratorRole.EDITOR
        for c in playlist.collaborators
    )


def is_collaborator(playlist: PlaylistModel, user: UserModel) -> bool:
    if not playlist.is_collaborative:
        return False
    return any(c.user_id == user.id for c in playlist.collaborators)


def ensure_can_view(playlist: PlaylistModel, user: UserModel | None) -> None:
    """Private playlists are visible to owner/admin/collaborators only (404)."""
    if playlist.visibility == PlaylistVisibility.PUBLIC:
        return
    if user is not None and (
        is_owner(playlist, user) or is_collaborator(playlist, user)
    ):
        return
    raise PlaylistNotFoundError


def ensure_owner(playlist: PlaylistModel, user: UserModel) -> None:
    if not is_owner(playlist, user):
        raise PlaylistPermissionError


def ensure_can_edit(playlist: PlaylistModel, user: UserModel) -> None:
    """Owner, admin, or editor collaborator."""
    if is_owner(playlist, user) or is_editor(playlist, user):
        return
    raise PlaylistPermissionError


def ensure_can_import(playlist: PlaylistModel, user: UserModel) -> None:
    """Import/sync target rule: admin, owner, or editor of an owned playlist."""
    if user.role == "admin":
        return
    if playlist.user_id is None or (
        playlist.user_id != user.id and not is_editor(playlist, user)
    ):
        raise PlaylistPermissionError
