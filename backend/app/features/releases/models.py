from __future__ import annotations

from datetime import datetime  # noqa: TC003 - runtime-evaluated by SQLAlchemy
from typing import TYPE_CHECKING, Any

from sqlalchemy import (
    JSON,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    String,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.associations import release_artist
from app.db.base import BaseModel
from app.db.types import UTCDateTime

if TYPE_CHECKING:
    from app.features.albums.models import AlbumModel
    from app.features.artists.models import ArtistModel
    from app.features.recordings.models import RecordingModel
    from app.features.songs.models import SongModel


class ReleaseModel(BaseModel):
    """A release (album or single) tracked by Melora.

    Provider-specific identifiers live in ReleaseIdentityModel. The legacy
    browse_id and audio_playlist_id columns remain during the compatibility
    period so existing API consumers and notifications continue to work.
    """

    artist_id: Mapped[str] = mapped_column(
        String, ForeignKey("artists.id", ondelete="CASCADE"), index=True
    )
    release_type: Mapped[str] = mapped_column(String, default="album")
    title: Mapped[str] = mapped_column(String)
    cover_image_url: Mapped[str | None] = mapped_column(String, nullable=True)
    release_date: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    year: Mapped[int | None] = mapped_column(nullable=True)
    browse_id: Mapped[str | None] = mapped_column(String, nullable=True)
    audio_playlist_id: Mapped[str | None] = mapped_column(String, nullable=True)

    artist: Mapped[ArtistModel] = relationship(
        "ArtistModel",
        back_populates="releases",
        lazy="raise",
    )
    favorite_albums: Mapped[list[AlbumModel]] = relationship(
        "AlbumModel", back_populates="release", lazy="raise"
    )
    credited_artists: Mapped[list[ArtistModel]] = relationship(
        "ArtistModel",
        secondary=release_artist,
        back_populates="credited_releases",
        lazy="raise",
    )
    tracks: Mapped[list[ReleaseTrackModel]] = relationship(
        "ReleaseTrackModel",
        back_populates="release",
        cascade="all, delete-orphan",
        passive_deletes=True,
        order_by="(ReleaseTrackModel.disc_number, ReleaseTrackModel.position)",
        lazy="raise",
    )
    identities: Mapped[list[ReleaseIdentityModel]] = relationship(
        "ReleaseIdentityModel",
        back_populates="release",
        cascade="all, delete-orphan",
        passive_deletes=True,
        lazy="raise",
    )

    __table_args__ = (
        UniqueConstraint("artist_id", "browse_id", name="uq_release_artist_browse"),
        Index("ix_releases_date", "release_date"),
    )


class ReleaseTrackModel(BaseModel):
    """A track position on a particular release, linked to its recording.

    The same recording may appear on multiple releases. Track rows therefore
    belong to releases, not directly to recordings, and can optionally point
    to a playable source song already known to Melora.
    """

    release_id: Mapped[str] = mapped_column(
        String, ForeignKey("releases.id", ondelete="CASCADE"), nullable=False
    )
    recording_id: Mapped[str | None] = mapped_column(
        String, ForeignKey("recordings.id", ondelete="SET NULL"), nullable=True
    )
    source_song_id: Mapped[str | None] = mapped_column(
        String, ForeignKey("songs.id", ondelete="SET NULL"), nullable=True
    )
    title: Mapped[str] = mapped_column(String, nullable=False)
    position: Mapped[int] = mapped_column(Integer, nullable=False)
    disc_number: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    duration: Mapped[int | None] = mapped_column(Integer, nullable=True)
    musicbrainz_track_id: Mapped[str | None] = mapped_column(String, nullable=True)
    musicbrainz_recording_id: Mapped[str | None] = mapped_column(String, nullable=True)

    release: Mapped[ReleaseModel] = relationship(
        "ReleaseModel", back_populates="tracks", lazy="raise"
    )
    recording: Mapped[RecordingModel | None] = relationship(
        "RecordingModel", back_populates="release_tracks", lazy="raise"
    )
    source_song: Mapped[SongModel | None] = relationship("SongModel", lazy="raise")

    __table_args__ = (
        UniqueConstraint(
            "release_id",
            "disc_number",
            "position",
            name="uq_release_track_disc_position",
        ),
        Index("ix_release_tracks_recording_id", "recording_id"),
        Index("ix_release_tracks_source_song_id", "source_song_id"),
        Index("ix_release_tracks_musicbrainz_recording_id", "musicbrainz_recording_id"),
    )


class ReleaseIdentityModel(BaseModel):
    """Maps a Melora release to an identifier from an external provider.

    Identity types distinguish different IDs issued by the same provider,
    such as a YouTube Music album browse ID and its audio playlist ID.
    Provider/external ID is intentionally indexed but not globally unique yet:
    legacy data may contain duplicate release rows for one upstream release.
    Those duplicates will be reconciled in a later catalogue migration.
    """

    __tablename__ = "release_identities"

    release_id: Mapped[str] = mapped_column(
        String, ForeignKey("releases.id", ondelete="CASCADE"), nullable=False
    )
    provider: Mapped[str] = mapped_column(String, nullable=False)
    identity_type: Mapped[str] = mapped_column(String, nullable=False)
    external_id: Mapped[str] = mapped_column(String, nullable=False)
    provider_metadata: Mapped[dict[str, Any] | None] = mapped_column(
        JSON, nullable=True
    )

    release: Mapped[ReleaseModel] = relationship(
        "ReleaseModel", back_populates="identities", lazy="raise"
    )

    __table_args__ = (
        UniqueConstraint(
            "release_id",
            "provider",
            "identity_type",
            "external_id",
            name="uq_release_identity_release_provider_type_external",
        ),
        Index(
            "ix_release_identities_provider_lookup",
            "provider",
            "identity_type",
            "external_id",
        ),
        Index("ix_release_identities_release_id", "release_id"),
    )


class ReleaseEnrichmentJobModel(BaseModel):
    """Durable, retryable queue for canonical release/tracklist enrichment."""

    __tablename__ = "release_enrichment_jobs"

    release_id: Mapped[str] = mapped_column(
        String, ForeignKey("releases.id", ondelete="CASCADE"), nullable=False
    )
    status: Mapped[str] = mapped_column(String, nullable=False, default="pending")
    attempts: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    available_at: Mapped[datetime] = mapped_column(UTCDateTime, nullable=False)
    locked_at: Mapped[datetime | None] = mapped_column(UTCDateTime, nullable=True)
    last_error: Mapped[str | None] = mapped_column(String, nullable=True)

    __table_args__ = (
        UniqueConstraint("release_id", name="uq_release_enrichment_job_release"),
        Index("ix_release_enrichment_jobs_status_available", "status", "available_at"),
    )
