"""Build playlist response schemas from ORM models (no queries)."""

from __future__ import annotations

from typing import TYPE_CHECKING, Any

from app.features.playlists.models import CollaboratorRole
from app.features.playlists.schemas import (
    PlaylistDetail,
    PlaylistSongOut,
    PlaylistSummary,
)

if TYPE_CHECKING:
    from app.features.playlists.models import PlaylistModel
    from app.features.songs.models import SongModel

CARD_THUMBNAILS = 4


def song_out(song: SongModel) -> PlaylistSongOut:
    return PlaylistSongOut(
        id=song.id,
        title=song.title,
        uploader=song.uploader,
        thumbnail=song.thumbnail,
        duration=song.duration,
        is_featured=bool(song.is_featured),
        is_published=bool(song.is_published),
        created_at=song.created_at.isoformat() if song.created_at is not None else None,
    )


def card_thumbnails(songs: list[SongModel]) -> list[str]:
    return [song.thumbnail for song in songs if song.thumbnail][:CARD_THUMBNAILS]


def _base_fields(
    playlist: PlaylistModel, *, current_user_id: str | None
) -> dict[str, Any]:
    is_owner = current_user_id is not None and playlist.user_id == current_user_id
    is_editor = is_owner or (
        current_user_id is not None
        and bool(playlist.is_collaborative)
        and any(
            c.user_id == current_user_id and c.role == CollaboratorRole.EDITOR
            for c in playlist.collaborators
        )
    )
    return {
        "id": playlist.id,
        "name": playlist.name,
        "created_at": playlist.created_at.isoformat()
        if playlist.created_at is not None
        else None,
        "visibility": playlist.visibility,
        "description": playlist.description,
        "cover_image_url": playlist.cover_image_url,
        "source_url": playlist.source_url,
        "follower_count": playlist.follower_count or 0,
        "is_collaborative": playlist.is_collaborative or False,
        "is_owner": is_owner,
        "is_editor": is_editor,
        "is_following": current_user_id is not None
        and any(f.id == current_user_id for f in playlist.followers),
    }


def summary(playlist: PlaylistModel, *, current_user_id: str | None) -> PlaylistSummary:
    """A playlist card for list endpoints: counts + thumbnails, no song array."""
    songs = playlist.songs
    return PlaylistSummary(
        **_base_fields(playlist, current_user_id=current_user_id),
        song_count=len(songs),
        total_duration=sum(song.duration or 0 for song in songs),
        thumbnails=card_thumbnails(songs),
    )


def detail(
    playlist: PlaylistModel,
    *,
    current_user_id: str | None,
    songs: list[SongModel],
    total: int,
    total_songs: int,
    total_duration: int,
) -> PlaylistDetail:
    return PlaylistDetail(
        **_base_fields(playlist, current_user_id=current_user_id),
        thumbnails=card_thumbnails(playlist.songs),
        songs=[song_out(song) for song in songs],
        total=total,
        total_songs=total_songs,
        total_duration=total_duration,
    )
