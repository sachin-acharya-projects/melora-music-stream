"""Background enrichment of canonical recording metadata for songs.

Queue mechanics (job states, retries, no-match rechecks) live in
:mod:`app.db.enrichment_queue`; this module defines which songs qualify and
how one song is enriched.
"""

from __future__ import annotations

from typing import TYPE_CHECKING

from app.core.config import settings
from app.db.enrichment_queue import EnrichmentOutcome, EnrichmentQueue
from app.db.job_queue import RetryPolicy
from app.features.recordings.models import (
    RecordingEnrichmentJobModel,
    RecordingIdentityModel,
)
from app.features.recordings.service import MatchStatus, RecordingService
from app.features.songs.models import SongModel

if TYPE_CHECKING:
    from sqlalchemy.orm import Session


class RecordingEnrichmentQueue(EnrichmentQueue):
    """Resolve songs to their MusicBrainz recording."""

    job_model = RecordingEnrichmentJobModel
    target_model = SongModel
    target_column = "song_id"
    label = "Recording enrichment"
    target_noun = "song"
    conflict_error = "MusicBrainz identity conflict"
    no_match_error = "No unambiguous MusicBrainz match"

    def candidate_ids(self, db: Session, limit: int) -> list[str]:
        verified_recording = (
            db.query(RecordingIdentityModel.id)
            .filter(
                RecordingIdentityModel.recording_id == SongModel.recording_id,
                RecordingIdentityModel.provider == "musicbrainz",
                RecordingIdentityModel.identity_type == "recording_id",
            )
            .exists()
        )
        return [
            song_id
            for (song_id,) in db.query(SongModel.id)
            .outerjoin(
                RecordingEnrichmentJobModel,
                RecordingEnrichmentJobModel.song_id == SongModel.id,
            )
            .filter(
                SongModel.artists.any(),
                RecordingEnrichmentJobModel.id.is_(None),
                ~verified_recording,
            )
            .order_by(SongModel.updated_at.desc())
            .limit(limit)
            .all()
        ]

    def enrich(self, db: Session, target: SongModel) -> EnrichmentOutcome:
        outcome = RecordingService(db).enrich_song_from_musicbrainz(
            target,
            minimum_score=settings.MUSICBRAINZ_MIN_MATCH_SCORE,
            duration_tolerance_seconds=settings.MUSICBRAINZ_DURATION_TOLERANCE_SECONDS,
        )
        db.commit()
        if outcome.status is MatchStatus.MATCHED:
            return EnrichmentOutcome("matched")
        if outcome.status is MatchStatus.CONFLICT:
            return EnrichmentOutcome("conflict", outcome.detail)
        return EnrichmentOutcome("no_match")

    def retry_policy(self) -> RetryPolicy:
        return RetryPolicy(
            max_attempts=settings.RECORDING_ENRICHMENT_MAX_ATTEMPTS,
            base_seconds=settings.RECORDING_ENRICHMENT_RETRY_BASE_SECONDS,
            max_seconds=settings.RECORDING_ENRICHMENT_RETRY_MAX_SECONDS,
        )


recording_enrichment_queue = RecordingEnrichmentQueue()
