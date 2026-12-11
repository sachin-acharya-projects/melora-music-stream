from __future__ import annotations

from datetime import date, datetime  # noqa: TC003 - runtime-evaluated by SQLAlchemy
from typing import TYPE_CHECKING, Any

from sqlalchemy import JSON, Date, ForeignKey, Index, Integer, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import BaseModel
from app.db.types import UTCDateTime

if TYPE_CHECKING:
    from app.features.releases.models import ReleaseTrackModel
    from app.features.songs.models import SongModel


class RecordingModel(BaseModel):
    """Provider-independent identity for one specific audio recording.

    A recording is distinct from a playable source: multiple YouTube videos or
    provider entries may point to the same recording. Different edits, live
    versions, remixes, and remasters should remain separate recordings.
    """

    title: Mapped[str | None] = mapped_column(String, nullable=True)
    duration: Mapped[int | None] = mapped_column(Integer, nullable=True)
    first_release_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    recording_metadata: Mapped[dict[str, Any] | None] = mapped_column(
        "metadata", JSON, nullable=True
    )

    songs: Mapped[list[SongModel]] = relationship(
        "SongModel", back_populates="recording", lazy="raise"
    )
    release_tracks: Mapped[list[ReleaseTrackModel]] = relationship(
        "ReleaseTrackModel", back_populates="recording", lazy="raise"
    )
    identities: Mapped[list[RecordingIdentityModel]] = relationship(
        "RecordingIdentityModel",
        back_populates="recording",
        cascade="all, delete-orphan",
        passive_deletes=True,
        lazy="raise",
    )


class RecordingIdentityModel(BaseModel):
    """An external identifier for a canonical recording.

    Provider IDs (for example MusicBrainz recording MBIDs) and standardized
    identifiers (ISRCs) are kept separate from Melora's recording ID and from
    playable SongModel IDs.
    """

    __tablename__ = "recording_identities"

    recording_id: Mapped[str] = mapped_column(
        String, ForeignKey("recordings.id", ondelete="CASCADE"), nullable=False
    )
    provider: Mapped[str] = mapped_column(String, nullable=False)
    identity_type: Mapped[str] = mapped_column(String, nullable=False)
    external_id: Mapped[str] = mapped_column(String, nullable=False)
    provider_metadata: Mapped[dict[str, Any] | None] = mapped_column(
        JSON, nullable=True
    )

    recording: Mapped[RecordingModel] = relationship(
        "RecordingModel", back_populates="identities", lazy="raise"
    )

    __table_args__ = (
        UniqueConstraint(
            "provider",
            "identity_type",
            "external_id",
            name="uq_recording_identity_provider_type_external",
        ),
        Index(
            "ix_recording_identities_recording_id",
            "recording_id",
        ),
    )


class RecordingEnrichmentJobModel(BaseModel):
    """Durable, retryable queue for background recording metadata enrichment."""

    __tablename__ = "recording_enrichment_jobs"

    song_id: Mapped[str] = mapped_column(
        String, ForeignKey("songs.id", ondelete="CASCADE"), nullable=False
    )
    status: Mapped[str] = mapped_column(String, nullable=False, default="pending")
    attempts: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    available_at: Mapped[datetime] = mapped_column(UTCDateTime, nullable=False)
    locked_at: Mapped[datetime | None] = mapped_column(UTCDateTime, nullable=True)
    last_error: Mapped[str | None] = mapped_column(String, nullable=True)

    __table_args__ = (
        UniqueConstraint("song_id", name="uq_recording_enrichment_job_song"),
        Index(
            "ix_recording_enrichment_jobs_status_available", "status", "available_at"
        ),
    )
