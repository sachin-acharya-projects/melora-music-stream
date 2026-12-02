from __future__ import annotations

from typing import TYPE_CHECKING

from sqlalchemy import Boolean, ForeignKey, Index, String, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.associations import playlist_song, song_artist
from app.db.base import BaseModel

if TYPE_CHECKING:
    from app.features.artists.models import ArtistModel
    from app.features.history.models import ListeningHistoryModel
    from app.features.playlists.models import PlaylistModel
    from app.features.recordings.models import RecordingModel


class SongModel(BaseModel):
    # Override id to remove the default UUID generation, as we use YouTube IDs
    id: Mapped[str] = mapped_column(String, primary_key=True, index=True)

    title: Mapped[str | None] = mapped_column(String, nullable=True)
    uploader: Mapped[str | None] = mapped_column(String, nullable=True)
    thumbnail: Mapped[str | None] = mapped_column(String, nullable=True)
    duration: Mapped[int | None] = mapped_column(nullable=True)
    is_featured: Mapped[bool] = mapped_column(Boolean, default=False)
    is_published: Mapped[bool] = mapped_column(Boolean, default=True)

    playlists: Mapped[list[PlaylistModel]] = relationship(
        "PlaylistModel",
        secondary=playlist_song,
        back_populates="songs",
    )

    artists: Mapped[list[ArtistModel]] = relationship(
        "ArtistModel",
        secondary=song_artist,
        back_populates="songs",
        lazy="selectin",
    )

    recording_id: Mapped[str | None] = mapped_column(
        String,
        ForeignKey("recordings.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )

    recording: Mapped[RecordingModel | None] = relationship(
        "RecordingModel", back_populates="songs", lazy="selectin"
    )

    listening_history: Mapped[list[ListeningHistoryModel]] = relationship(
        "ListeningHistoryModel",
        back_populates="song",
        lazy="selectin",
    )

    __table_args__ = (
        # Case-insensitive uploader lookups (artist registration, admin search).
        Index("ix_songs_uploader_lower", func.lower(uploader)),
    )
