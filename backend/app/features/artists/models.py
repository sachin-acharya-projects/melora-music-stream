from __future__ import annotations

from datetime import datetime  # noqa: TC003 - runtime-evaluated by SQLAlchemy
from typing import TYPE_CHECKING, Any

from sqlalchemy import (
    JSON,
    Boolean,
    Float,
    ForeignKey,
    Index,
    Integer,
    String,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.associations import release_artist, song_artist, user_artist_follows
from app.db.base import BaseModel

if TYPE_CHECKING:
    from app.features.releases.models import ReleaseModel
    from app.features.songs.models import SongModel
    from app.features.users.models import UserModel


class ArtistModel(BaseModel):
    name: Mapped[str] = mapped_column(String, index=True)
    slug: Mapped[str] = mapped_column(String, unique=True, index=True)
    thumbnail_url: Mapped[str | None] = mapped_column(String, nullable=True)
    bio: Mapped[str | None] = mapped_column(String, nullable=True)
    genres: Mapped[list[str]] = mapped_column(JSON, default=list)
    external_ids: Mapped[dict[str, str | None]] = mapped_column(
        JSON,
        default=lambda: {
            "youtube_channel_id": None,
            "musicbrainz_id": None,
            "lastfm_id": None,
            "spotify_id": None,
        },
    )
    channel_metadata: Mapped[dict[str, Any] | None] = mapped_column(JSON, nullable=True)
    monthly_listeners: Mapped[int | None] = mapped_column(Integer, nullable=True)
    follower_count: Mapped[int] = mapped_column(default=0)
    is_featured: Mapped[bool] = mapped_column(Boolean, default=False)
    is_published: Mapped[bool] = mapped_column(Boolean, default=True)
    enriched_at: Mapped[datetime | None] = mapped_column(nullable=True)
    entity_type: Mapped[str] = mapped_column(String, default="unknown", index=True)
    identity_status: Mapped[str] = mapped_column(
        String, default="unverified", index=True
    )
    identity_confidence: Mapped[float | None] = mapped_column(Float, nullable=True)
    identity_source: Mapped[str | None] = mapped_column(String, nullable=True)

    songs: Mapped[list[SongModel]] = relationship(
        "SongModel",
        secondary=song_artist,
        back_populates="artists",
    )

    followers: Mapped[list[UserModel]] = relationship(
        "UserModel",
        secondary=user_artist_follows,
        back_populates="followed_artists",
        lazy="selectin",
    )

    identities: Mapped[list[ArtistIdentityModel]] = relationship(
        "ArtistIdentityModel",
        back_populates="artist",
        cascade="all, delete-orphan",
        lazy="selectin",
    )

    credited_releases: Mapped[list[ReleaseModel]] = relationship(
        "ReleaseModel",
        secondary=release_artist,
        back_populates="credited_artists",
        lazy="selectin",
    )

    releases: Mapped[list[ReleaseModel]] = relationship(
        "ReleaseModel",
        back_populates="artist",
        cascade="all, delete-orphan",
        lazy="selectin",
    )


class ArtistIdentityModel(BaseModel):
    __tablename__ = "artist_identities"

    """A provider-specific identity attached to a Melora canonical artist.

    ArtistModel.id remains Melora's stable internal identifier. Provider IDs
    are mapped separately so multiple sources can refer to one artist.
    """

    artist_id: Mapped[str] = mapped_column(
        String, ForeignKey("artists.id", ondelete="CASCADE"), nullable=False
    )
    provider: Mapped[str] = mapped_column(String, nullable=False)
    external_id: Mapped[str] = mapped_column(String, nullable=False)
    is_primary: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    provider_metadata: Mapped[dict[str, Any] | None] = mapped_column(
        JSON, nullable=True
    )

    artist: Mapped[ArtistModel] = relationship(
        "ArtistModel", back_populates="identities", lazy="selectin"
    )

    __table_args__ = (
        UniqueConstraint(
            "provider", "external_id", name="uq_artist_identity_provider_external"
        ),
        Index("ix_artist_identities_artist_provider", "artist_id", "provider"),
    )
