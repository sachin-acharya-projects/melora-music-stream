"""Release persistence: catalogue rows, provider identities and tracklists."""

from __future__ import annotations

from typing import TYPE_CHECKING, Any

from app.db.associations import release_artist, user_artist_follows
from app.features.artists.models import ArtistModel
from app.features.notifications.models import NotificationModel
from app.features.recordings.models import RecordingIdentityModel
from app.features.releases.models import (
    ReleaseIdentityModel,
    ReleaseModel,
    ReleaseTrackModel,
)
from app.features.songs.models import SongModel

if TYPE_CHECKING:
    from datetime import datetime

    from sqlalchemy.orm import Session

ARTIST_PAGE_SIZE = 100


class ReleaseRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    # -- artists ------------------------------------------------------------
    def followed_artists_page(self, *, after_id: str, limit: int) -> list[ArtistModel]:
        """Artists followed by at least one user, keyset-paginated by id."""
        followed = self.db.query(user_artist_follows.c.artist_id).distinct()
        return (
            self.db.query(ArtistModel)
            .filter(ArtistModel.id.in_(followed), ArtistModel.id > after_id)
            .order_by(ArtistModel.id)
            .limit(limit)
            .all()
        )

    def followed_artist_ids(self, user_id: str) -> list[str]:
        return [
            artist_id
            for (artist_id,) in self.db.query(user_artist_follows.c.artist_id).filter(
                user_artist_follows.c.user_id == user_id
            )
        ]

    # -- releases -----------------------------------------------------------
    def releases_for_artist(self, artist_id: str) -> list[ReleaseModel]:
        return (
            self.db.query(ReleaseModel)
            .filter(ReleaseModel.artist_id == artist_id)
            .all()
        )

    def add(self, release: ReleaseModel) -> None:
        self.db.add(release)
        self.db.flush()

    def recent_for_artists(
        self,
        artist_ids: list[str],
        *,
        since: datetime,
        artist_id: str | None,
        limit: int,
        offset: int,
    ) -> tuple[int, list[tuple[ReleaseModel, ArtistModel]]]:
        query = self.db.query(ReleaseModel).filter(
            ReleaseModel.artist_id.in_(artist_ids),
            ReleaseModel.release_date.isnot(None),
            ReleaseModel.release_date >= since,
        )
        if artist_id:
            query = query.filter(ReleaseModel.artist_id == artist_id)
        total = query.count()
        rows = (
            query.join(ArtistModel, ArtistModel.id == ReleaseModel.artist_id)
            .with_entities(ReleaseModel, ArtistModel)
            .order_by(ReleaseModel.release_date.desc())
            .offset(offset)
            .limit(limit)
            .all()
        )
        return total, [(release, artist) for release, artist in rows]

    def notified_release_ids(self, user_id: str) -> set[str]:
        notified: set[str] = set()
        for (data,) in self.db.query(NotificationModel.data).filter(
            NotificationModel.user_id == user_id,
            NotificationModel.type == "new_release",
        ):
            if isinstance(data, dict) and data.get("release_id"):
                notified.add(str(data["release_id"]))
        return notified

    def credited_artist_names(self, release: ReleaseModel) -> list[str]:
        """Credited artists, falling back to the owning artist."""
        names = [
            name
            for (name,) in self.db.query(ArtistModel.name)
            .join(release_artist, release_artist.c.artist_id == ArtistModel.id)
            .filter(release_artist.c.release_id == release.id)
            if name
        ]
        if names:
            return names
        owner = (
            self.db.query(ArtistModel.name)
            .filter(ArtistModel.id == release.artist_id)
            .scalar()
        )
        return [owner] if owner else []

    # -- identities ---------------------------------------------------------
    def has_identity(
        self, release_id: str, *, provider: str, identity_type: str, external_id: str
    ) -> bool:
        return (
            self.db.query(ReleaseIdentityModel.id)
            .filter(
                ReleaseIdentityModel.release_id == release_id,
                ReleaseIdentityModel.provider == provider,
                ReleaseIdentityModel.identity_type == identity_type,
                ReleaseIdentityModel.external_id == external_id,
            )
            .first()
            is not None
        )

    def identity_owner(
        self, *, provider: str, identity_type: str, external_id: str
    ) -> str | None:
        row = (
            self.db.query(ReleaseIdentityModel.release_id)
            .filter(
                ReleaseIdentityModel.provider == provider,
                ReleaseIdentityModel.identity_type == identity_type,
                ReleaseIdentityModel.external_id == external_id,
            )
            .first()
        )
        return row[0] if row else None

    def has_identity_type(
        self, release_id: str, *, provider: str, identity_type: str
    ) -> bool:
        return (
            self.db.query(ReleaseIdentityModel.id)
            .filter(
                ReleaseIdentityModel.release_id == release_id,
                ReleaseIdentityModel.provider == provider,
                ReleaseIdentityModel.identity_type == identity_type,
            )
            .first()
            is not None
        )

    def add_identity(
        self, release_id: str, *, provider: str, identity_type: str, external_id: str
    ) -> None:
        self.db.add(
            ReleaseIdentityModel(
                release_id=release_id,
                provider=provider,
                identity_type=identity_type,
                external_id=external_id,
            )
        )

    # -- tracklists ---------------------------------------------------------
    def tracks(self, release_id: str) -> list[ReleaseTrackModel]:
        return (
            self.db.query(ReleaseTrackModel)
            .filter(ReleaseTrackModel.release_id == release_id)
            .order_by(ReleaseTrackModel.disc_number, ReleaseTrackModel.position)
            .all()
        )

    def recording_ids_by_mbid(self, mbids: set[str]) -> dict[str, str]:
        if not mbids:
            return {}
        rows = self.db.query(
            RecordingIdentityModel.external_id, RecordingIdentityModel.recording_id
        ).filter(
            RecordingIdentityModel.provider == "musicbrainz",
            RecordingIdentityModel.identity_type == "recording_id",
            RecordingIdentityModel.external_id.in_(mbids),
        )
        return {str(ext): str(rec) for ext, rec in rows}

    def song_ids_by_recording(self, recording_ids: set[str]) -> dict[str, str]:
        """First playable song per recording."""
        if not recording_ids:
            return {}
        result: dict[str, str] = {}
        rows = self.db.query(SongModel.recording_id, SongModel.id).filter(
            SongModel.recording_id.in_(recording_ids)
        )
        for recording_id, song_id in rows:
            if recording_id is not None:
                result.setdefault(recording_id, song_id)
        return result

    def replace_tracks(self, release_id: str, tracks: list[dict[str, Any]]) -> None:
        self.db.query(ReleaseTrackModel).filter(
            ReleaseTrackModel.release_id == release_id
        ).delete(synchronize_session=False)
        for spec in tracks:
            self.db.add(ReleaseTrackModel(release_id=release_id, **spec))
