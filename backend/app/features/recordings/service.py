"""Canonical recording identity helpers.

SongModel remains the playable-source record (currently keyed by YouTube video
ID). RecordingModel represents the underlying recording and can be shared by
multiple playable sources after a confident metadata match.
"""

from __future__ import annotations

import logging
import re
from dataclasses import dataclass
from enum import StrEnum
from typing import TYPE_CHECKING, Any

from app.features.recordings.matching import (
    build_query,
    strict_matches,
    within_duration,
)
from app.features.recordings.models import RecordingIdentityModel, RecordingModel
from app.features.recordings.repository import (
    MUSICBRAINZ,
    RECORDING_ID,
    RecordingRepository,
)
from app.integrations.musicbrainz.client import MusicBrainzClient, musicbrainz_client

if TYPE_CHECKING:
    from sqlalchemy.orm import Session

    from app.features.songs.models import SongModel

logger = logging.getLogger(__name__)

_ISRC = re.compile(r"[A-Z]{2}[A-Z0-9]{3}[0-9]{7}")


class MatchStatus(StrEnum):
    MATCHED = "matched"
    NO_MATCH = "no_match"
    CONFLICT = "conflict"


@dataclass(frozen=True)
class EnrichmentOutcome:
    """Result of one enrichment attempt.

    ``CONFLICT`` (the provider identity already belongs to another Melora
    entity) is distinct from ``NO_MATCH`` so queues can park it for review
    instead of rechecking it like a coverage miss.
    """

    status: MatchStatus
    recording: RecordingModel | None = None
    detail: str | None = None


class RecordingIdentityConflictError(ValueError):
    """An external identity is already linked to a different recording."""

    def __init__(self) -> None:
        super().__init__(
            "This external recording identity is already linked to "
            "a different Melora recording."
        )


class InvalidIdentityError(ValueError):
    def __init__(self) -> None:
        super().__init__("provider, identity_type, and external_id are required")


class RecordingService:
    def __init__(
        self,
        db: Session,
        *,
        repository: RecordingRepository | None = None,
        musicbrainz: MusicBrainzClient = musicbrainz_client,
    ) -> None:
        self.db = db
        self.recordings = repository or RecordingRepository(db)
        self.musicbrainz = musicbrainz

    def ensure_recording_for_song(self, song: SongModel) -> RecordingModel:
        """Return the song's recording, creating a provisional one if needed."""
        if song.recording is not None:
            return song.recording
        recording = RecordingModel(
            title=song.title,
            duration=song.duration,
            recording_metadata={"identity_status": "provisional"},
        )
        self.recordings.add(recording)
        song.recording = recording
        self.db.flush()
        return recording

    def add_identity(
        self,
        *,
        recording: RecordingModel,
        provider: str,
        identity_type: str,
        external_id: str,
        provider_metadata: dict[str, Any] | None = None,
    ) -> RecordingIdentityModel:
        """Attach an external ID without merging or reassigning recordings."""
        provider = provider.strip().lower()
        identity_type = identity_type.strip().lower()
        external_id = external_id.strip()
        if not provider or not identity_type or not external_id:
            raise InvalidIdentityError

        existing = self.recordings.find_identity(
            provider=provider, identity_type=identity_type, external_id=external_id
        )
        if existing is not None:
            if existing.recording_id != recording.id:
                raise RecordingIdentityConflictError
            if provider_metadata:
                existing.provider_metadata = provider_metadata
            return existing

        identity = RecordingIdentityModel(
            recording_id=recording.id,
            provider=provider,
            identity_type=identity_type,
            external_id=external_id,
            provider_metadata=provider_metadata,
        )
        self.recordings.add_identity(identity)
        return identity

    def enrich_song_from_musicbrainz(
        self,
        song: SongModel,
        *,
        minimum_score: int = 95,
        duration_tolerance_seconds: int = 5,
    ) -> EnrichmentOutcome:
        """Attach MusicBrainz/ISRC identities only after a strict metadata match.

        Requires linked artist credits; uploader/channel names are not treated
        as artist credits. This method never merges existing recordings.
        """
        # A stored MusicBrainz identity is the durable cache; avoid repeating
        # upstream requests on subsequent worker cycles.
        if song.recording is not None and self.recordings.musicbrainz_id_of(
            song.recording.id
        ):
            return EnrichmentOutcome(MatchStatus.MATCHED, song.recording)

        candidate = self._find_candidate(
            song,
            minimum_score=minimum_score,
            duration_tolerance_seconds=duration_tolerance_seconds,
        )
        if isinstance(candidate, EnrichmentOutcome):
            return candidate

        mbid = str(candidate["id"])
        detail = self.musicbrainz.recording(mbid)
        resolved = self._resolve_recording(song, mbid, score=candidate.get("score"))
        if isinstance(resolved, EnrichmentOutcome):
            return resolved

        # Reconcile release tracks using the persisted provider ID, never title.
        self.recordings.link_release_tracks(
            musicbrainz_recording_id=mbid, recording_id=resolved.id, song_id=song.id
        )
        self._attach_isrcs(resolved, detail.get("isrcs", []))
        resolved.title = str(detail.get("title") or song.title)
        if detail.get("length"):
            resolved.duration = round(int(detail["length"]) / 1000)
        resolved.recording_metadata = {
            **(resolved.recording_metadata or {}),
            "identity_status": "verified",
            "metadata_source": "musicbrainz",
        }
        self.db.flush()
        return EnrichmentOutcome(MatchStatus.MATCHED, resolved)

    def _find_candidate(
        self, song: SongModel, *, minimum_score: int, duration_tolerance_seconds: int
    ) -> dict[str, Any] | EnrichmentOutcome:
        artist_names = [artist.name for artist in song.artists if artist.name]
        if not song.title or not artist_names:
            return EnrichmentOutcome(
                MatchStatus.NO_MATCH, detail="Missing title or artists"
            )
        results = self.musicbrainz.search_recordings(
            build_query("recording", song.title, artist_names), limit=10
        )
        matches = [
            item
            for item in strict_matches(
                results,
                title=song.title,
                artist_names=artist_names,
                minimum_score=minimum_score,
            )
            if within_duration(item, song.duration, duration_tolerance_seconds)
        ]
        if len(matches) != 1:
            logger.info(
                "MusicBrainz recording unresolved for song %s (%d strict matches)",
                song.id,
                len(matches),
            )
            return EnrichmentOutcome(
                MatchStatus.NO_MATCH, detail=f"{len(matches)} strict matches"
            )
        return matches[0]

    def _resolve_recording(
        self, song: SongModel, mbid: str, *, score: object
    ) -> RecordingModel | EnrichmentOutcome:
        """The canonical recording for ``mbid``, linking ``song`` to it."""
        current = song.recording
        if current is not None:
            existing_mbid = self.recordings.musicbrainz_id_of(current.id)
            if existing_mbid is not None and existing_mbid != mbid:
                logger.warning(
                    "Song %s already belongs to a different MusicBrainz recording",
                    song.id,
                )
                return EnrichmentOutcome(
                    MatchStatus.CONFLICT,
                    detail="Song is linked to a different MusicBrainz recording",
                )

        verified = self.recordings.find_identity(
            provider=MUSICBRAINZ, identity_type=RECORDING_ID, external_id=mbid
        )
        # Multiple playable sources (an official video and an audio upload)
        # may resolve to the same recording. Reuse that canonical row instead
        # of leaving duplicate provisional recordings.
        if verified is not None:
            recording = self.recordings.get(verified.recording_id)
            if recording is None:
                logger.error(
                    "MusicBrainz identity %s points to missing recording %s",
                    mbid,
                    verified.recording_id,
                )
                return EnrichmentOutcome(
                    MatchStatus.CONFLICT,
                    detail="Identity points to a missing recording",
                )
            if current is None or current.id != recording.id:
                song.recording = recording
                self.db.flush()
            return recording

        recording = self.ensure_recording_for_song(song)
        try:
            self.add_identity(
                recording=recording,
                provider=MUSICBRAINZ,
                identity_type=RECORDING_ID,
                external_id=mbid,
                provider_metadata={"score": score},
            )
        except RecordingIdentityConflictError:
            # A concurrent worker inserted the identity after the lookup.
            # Roll back rather than reassigning identities.
            self.db.rollback()
            logger.warning("MusicBrainz recording %s was assigned concurrently", mbid)
            return EnrichmentOutcome(
                MatchStatus.CONFLICT,
                detail="MusicBrainz recording is linked to another recording",
            )
        return recording

    def _attach_isrcs(self, recording: RecordingModel, isrcs: list[Any]) -> None:
        for isrc in isrcs:
            code = str(isrc).strip().upper()
            if not _ISRC.fullmatch(code):
                continue
            try:
                self.add_identity(
                    recording=recording,
                    provider="isrc",
                    identity_type="code",
                    external_id=code,
                )
            except RecordingIdentityConflictError:
                logger.info("ISRC %s already linked elsewhere; not reassigned", code)
