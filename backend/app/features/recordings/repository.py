"""Recording identity persistence."""

from __future__ import annotations

from typing import TYPE_CHECKING

from app.features.recordings.models import RecordingIdentityModel, RecordingModel
from app.features.releases.models import ReleaseTrackModel

if TYPE_CHECKING:
    from sqlalchemy.orm import Session

MUSICBRAINZ = "musicbrainz"
RECORDING_ID = "recording_id"


class RecordingRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get(self, recording_id: str) -> RecordingModel | None:
        return self.db.get(RecordingModel, recording_id)

    def add(self, recording: RecordingModel) -> None:
        self.db.add(recording)
        self.db.flush()

    def find_identity(
        self, *, provider: str, identity_type: str, external_id: str
    ) -> RecordingIdentityModel | None:
        return (
            self.db.query(RecordingIdentityModel)
            .filter(
                RecordingIdentityModel.provider == provider,
                RecordingIdentityModel.identity_type == identity_type,
                RecordingIdentityModel.external_id == external_id,
            )
            .one_or_none()
        )

    def musicbrainz_id_of(self, recording_id: str) -> str | None:
        row = (
            self.db.query(RecordingIdentityModel.external_id)
            .filter(
                RecordingIdentityModel.recording_id == recording_id,
                RecordingIdentityModel.provider == MUSICBRAINZ,
                RecordingIdentityModel.identity_type == RECORDING_ID,
            )
            .first()
        )
        return row[0] if row else None

    def add_identity(self, identity: RecordingIdentityModel) -> None:
        self.db.add(identity)
        self.db.flush()

    def link_release_tracks(
        self, *, musicbrainz_recording_id: str, recording_id: str, song_id: str
    ) -> None:
        """Point release tracks with this MusicBrainz id at the recording.

        Keeps an existing playable-source choice stable: the source song is
        only filled where none is set yet.
        """
        query = self.db.query(ReleaseTrackModel).filter(
            ReleaseTrackModel.musicbrainz_recording_id == musicbrainz_recording_id
        )
        query.update(
            {ReleaseTrackModel.recording_id: recording_id}, synchronize_session=False
        )
        query.filter(ReleaseTrackModel.source_song_id.is_(None)).update(
            {ReleaseTrackModel.source_song_id: song_id}, synchronize_session=False
        )
