import logging
from typing import Any

from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.core.messages import Messages
from app.features.playlists.models import PlaylistModel
from app.features.playlists.schemas import PlaylistImport
from app.features.playlists.service import PlaylistService
from app.features.songs.models import SongModel
from app.features.songs.schemas import Song
from app.features.users.models import UserModel
from app.integrations.youtube.ytdlp import youtube_service

logger = logging.getLogger(__name__)


class PlaylistImportService:
    """Import playlists from YouTube into a Melora playlist."""

    @staticmethod
    def import_playlist(
        db: Session, data: PlaylistImport, user: UserModel
    ) -> dict[str, Any]:
        """Import a playlist from YouTube. Raises HTTPException on failure."""
        try:
            songs_data = youtube_service.extract_playlist_info(data.url)
        except Exception:
            logger.warning("Playlist import extraction failed", exc_info=True)
            raise HTTPException(
                status_code=502, detail=Messages.PLAYLIST_IMPORT_FAILED
            ) from None
        if not songs_data:
            raise HTTPException(status_code=400, detail=Messages.PLAYLIST_IMPORT_FAILED)

        db_playlist = PlaylistImportService._get_or_create_playlist_for_import(
            db, data, user
        )
        db_playlist.source_url = data.url
        db.flush()

        # De-duplicate by video id (YouTube playlists may repeat videos) and skip
        # malformed entries that failed to resolve an id.
        songs_by_id: dict[str, Song] = {}
        for s_data in songs_data:
            song_id = s_data.get("id")
            if not song_id:
                continue
            songs_by_id[song_id] = Song(
                id=song_id,
                title=s_data.get("title") or "Unknown Title",
                uploader=s_data.get("uploader") or "Unknown Artist",
                thumbnail=s_data.get("thumbnail") or "",
                duration=s_data.get("duration") or 0,
            )

        current_song_ids = {str(s.id) for s in db_playlist.songs}
        new_songs = [
            song
            for song_id, song in songs_by_id.items()
            if song_id not in current_song_ids
        ]

        if new_songs:
            existing_songs = {
                song.id: song
                for song in db.query(SongModel)
                .filter(SongModel.id.in_(list(songs_by_id)))
                .all()
            }
            for song in new_songs:
                db_song = existing_songs.get(song.id)
                if db_song is None:
                    db_song = SongModel(
                        id=song.id,
                        title=song.title,
                        uploader=song.uploader,
                        thumbnail=song.thumbnail,
                        duration=song.duration,
                    )
                    db.add(db_song)
                    existing_songs[song.id] = db_song
                PlaylistService.append_song(db, db_playlist, db_song)
            db.commit()

        return {
            "message": "Imported",
            "count": len(new_songs),
            "playlist_id": db_playlist.id,
        }

    @staticmethod
    def sync_playlist(
        db: Session, *, playlist_id: str, user: UserModel
    ) -> dict[str, Any]:
        """Re-import from a playlist's stored source URL, adding new songs."""
        db_playlist = (
            db.query(PlaylistModel).filter(PlaylistModel.id == playlist_id).first()
        )
        if db_playlist is None:
            raise HTTPException(status_code=404, detail=Messages.PLAYLIST_NOT_FOUND)

        PlaylistImportService._ensure_owner(db_playlist, user)

        if not db_playlist.source_url:
            raise HTTPException(
                status_code=400, detail=Messages.PLAYLIST_SOURCE_URL_NOT_SET
            )

        return PlaylistImportService.import_playlist(
            db,
            PlaylistImport(url=db_playlist.source_url, id=playlist_id),
            user,
        )

    @staticmethod
    def _get_or_create_playlist_for_import(
        db: Session, data: PlaylistImport, user: UserModel
    ) -> PlaylistModel:
        """Get or create a playlist for import. Owner or admin for existing. Raises HTTPException on failure."""
        if data.id:
            db_playlist = (
                db.query(PlaylistModel).filter(PlaylistModel.id == data.id).first()
            )
            if db_playlist is None:
                raise HTTPException(
                    status_code=404, detail=Messages.PLAYLIST_NOT_FOUND_BY_ID
                )
            PlaylistImportService._ensure_owner(db_playlist, user)
            return db_playlist

        if data.name:
            db_playlist = (
                db.query(PlaylistModel).filter(PlaylistModel.name == data.name).first()
            )
            if db_playlist is None:
                db_playlist = PlaylistModel(name=data.name, user_id=user.id)
                db.add(db_playlist)
                db.commit()
                db.refresh(db_playlist)
            else:
                PlaylistImportService._ensure_owner(db_playlist, user)
            return db_playlist

        raise HTTPException(
            status_code=400, detail=Messages.PLAYLIST_ID_OR_NAME_REQUIRED
        )

    @staticmethod
    def _ensure_owner(playlist: PlaylistModel, user: UserModel) -> None:
        """Ensure a user is the playlist owner, an admin, or an editor collaborator."""
        if user.role == "admin":
            return
        is_editor = playlist.is_collaborative and any(
            c.user_id == user.id and c.role == "editor" for c in playlist.collaborators
        )
        if playlist.user_id is None or (playlist.user_id != user.id and not is_editor):
            raise HTTPException(
                status_code=403,
                detail=Messages.NO_PERMISSION_TO_MODIFY_PLAYLIST,
            )
