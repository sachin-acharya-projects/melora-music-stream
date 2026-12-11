"""Song persistence and related-song lookups."""

from __future__ import annotations

from typing import TYPE_CHECKING, Any

from app.core.config import settings
from app.features.songs.models import SongModel
from app.features.songs.repository import SongRepository
from app.features.songs.schemas import LibrarySong, SongOut
from app.integrations.ytmusic.client import YTMusicService, ytmusic_service

if TYPE_CHECKING:
    from sqlalchemy.orm import Session

    from app.features.songs.schemas import Song


class SongService:
    """Song persistence, serialization, and lookups."""

    def __init__(
        self,
        db: Session,
        *,
        repository: SongRepository | None = None,
        catalog: YTMusicService = ytmusic_service,
    ) -> None:
        self.db = db
        self.songs = repository or SongRepository(db)
        self.catalog = catalog

    @staticmethod
    def serialize(song: SongModel) -> dict[str, Any]:
        """Serialize a song model to the API response shape."""
        return {
            "id": song.id,
            "title": song.title,
            "uploader": song.uploader,
            "thumbnail": song.thumbnail,
            "duration": song.duration,
            "is_featured": bool(song.is_featured),
            "is_published": bool(song.is_published),
            "created_at": song.created_at.isoformat()
            if song.created_at is not None
            else None,
        }

    def upsert(self, song: Song) -> SongModel:
        """Idempotently create or refresh a song.

        Artists are deliberately not created or linked here: queue sync and
        playlist adds must never register artists. Materialization happens
        once the play threshold is met (artists feature).
        """
        db_song = self.songs.get(song.id)
        if db_song is None:
            db_song = SongModel(
                id=song.id,
                title=song.title,
                uploader=song.uploader,
                thumbnail=song.thumbnail,
                duration=song.duration,
            )
            self.songs.add(db_song)
            self.db.commit()
            self.db.refresh(db_song)
            return db_song

        # Heal stale metadata (e.g. zero durations from flat extraction)
        # whenever a fresher value comes through any add/play/import path.
        dirty = False
        for field in ("title", "uploader", "thumbnail", "duration"):
            value = getattr(song, field)
            if value and value != getattr(db_song, field):
                setattr(db_song, field, value)
                dirty = True
        if dirty:
            self.db.commit()
            self.db.refresh(db_song)
        return db_song

    @staticmethod
    def upsert_song(db: Session, song: Song) -> SongModel:
        """Compatibility shim for callers that have no SongService instance."""
        return SongService(db).upsert(song)

    def library_related(
        self, song_id: str, *, limit: int = settings.SIMILAR_SONGS_LIMIT
    ) -> list[LibrarySong]:
        """Other published songs from the same uploader, newest first."""
        current = self.songs.get(song_id)
        if current is None or not current.uploader:
            return []
        return [
            LibrarySong.model_validate(self.serialize(song))
            for song in self.songs.published_by_uploader(
                current.uploader, exclude_id=song_id, limit=limit
            )
        ]

    def related(self, song_id: str, *, limit: int) -> list[SongOut]:
        """Library songs by the same uploader, topped up with YTMusic picks."""
        related: list[SongOut] = list(self.library_related(song_id, limit=limit))
        if len(related) >= limit:
            return related
        seen = {song.id for song in related}
        # Failure-safe helper: returns [] when YouTube Music is unavailable.
        for song in self.catalog.related_songs(song_id, limit=limit):
            if len(related) >= limit:
                break
            if song.get("id") and song["id"] not in seen:
                related.append(SongOut.model_validate(song))
                seen.add(song["id"])
        return related
