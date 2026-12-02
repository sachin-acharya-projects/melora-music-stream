"""Database-backed background processing for canonical recording metadata.

Job states: ``pending`` (due at ``available_at``), ``processing`` (leased),
``completed``, ``conflict`` (provider identity already owned by another
recording; parked for review, never retried automatically) and ``failed``
(retries exhausted).
"""

from __future__ import annotations

import logging
from datetime import UTC, datetime
from typing import TYPE_CHECKING

from sqlalchemy.exc import IntegrityError, SQLAlchemyError

from app.core.config import settings
from app.db import job_queue
from app.db.job_queue import Lease, RetryPolicy
from app.features.recordings.models import (
    RecordingEnrichmentJobModel,
    RecordingIdentityModel,
)
from app.features.recordings.service import MatchStatus, RecordingService
from app.features.songs.models import SongModel
from app.integrations.musicbrainz.client import MusicBrainzError

if TYPE_CHECKING:
    from sqlalchemy.orm import Session

logger = logging.getLogger(__name__)

# Errors that mean "try again later" (provider/network/database/bad payload).
RETRYABLE_ERRORS = (MusicBrainzError, SQLAlchemyError, ValueError, TypeError)


def _retry_policy() -> RetryPolicy:
    return RetryPolicy(
        max_attempts=settings.RECORDING_ENRICHMENT_MAX_ATTEMPTS,
        base_seconds=settings.RECORDING_ENRICHMENT_RETRY_BASE_SECONDS,
        max_seconds=settings.RECORDING_ENRICHMENT_RETRY_MAX_SECONDS,
    )


class RecordingEnrichmentQueue:
    """Idempotent enqueue/claim/retry operations for recording enrichment."""

    @staticmethod
    def enqueue_candidates(db: Session, *, limit: int = 100) -> int:
        # Exclude songs that already have a queue row before applying the
        # batch limit. Otherwise a page of recent completed/deferred jobs can
        # starve older songs indefinitely.
        verified_recording = (
            db.query(RecordingIdentityModel.id)
            .filter(
                RecordingIdentityModel.recording_id == SongModel.recording_id,
                RecordingIdentityModel.provider == "musicbrainz",
                RecordingIdentityModel.identity_type == "recording_id",
            )
            .exists()
        )
        song_ids = [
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
        queued = 0
        now = datetime.now(UTC)
        for song_id in song_ids:
            try:
                # Concurrent workers can enqueue the same song. A savepoint
                # keeps the batch transaction usable on conflict.
                with db.begin_nested():
                    db.add(
                        RecordingEnrichmentJobModel(
                            song_id=song_id,
                            status="pending",
                            attempts=0,
                            available_at=now,
                        )
                    )
                    db.flush()
                queued += 1
            except IntegrityError:
                continue
        if queued:
            db.commit()
        return queued

    @staticmethod
    def process_one(db: Session) -> bool:
        """Process one due job. Returns False when the queue has nothing due."""
        now = datetime.now(UTC)
        lease = job_queue.claim_next(
            db, RecordingEnrichmentJobModel, RecordingEnrichmentJobModel.song_id, now
        )
        if lease is None:
            return False
        if isinstance(lease, Lease):
            RecordingEnrichmentQueue._run(db, lease, now)
        return True

    @staticmethod
    def _run(db: Session, lease: Lease, now: datetime) -> None:
        model = RecordingEnrichmentJobModel
        song = db.get(SongModel, lease.target_id)
        if song is None:
            job_queue.delete_job(db, model, lease.job_id)
            return
        try:
            outcome = RecordingService(db).enrich_song_from_musicbrainz(
                song,
                minimum_score=settings.MUSICBRAINZ_MIN_MATCH_SCORE,
                duration_tolerance_seconds=settings.MUSICBRAINZ_DURATION_TOLERANCE_SECONDS,
            )
            db.commit()
        except RETRYABLE_ERRORS as exc:
            db.rollback()
            job_queue.record_failure(
                db, model, lease, now=now, exc=exc, policy=_retry_policy()
            )
            logger.warning(
                "Recording enrichment failed for song %s",
                lease.target_id,
                exc_info=True,
            )
            return

        if outcome.status is MatchStatus.MATCHED:
            job_queue.finish(db, model, lease, status="completed")
        elif outcome.status is MatchStatus.CONFLICT:
            # Retrying cannot resolve an identity owned by another recording.
            job_queue.finish(
                db,
                model,
                lease,
                status="conflict",
                error=outcome.detail or "MusicBrainz identity conflict",
            )
        else:
            # A clean no-match is not a transient failure. Keep it pending for
            # a slow recheck because MusicBrainz coverage can improve.
            job_queue.finish(
                db,
                model,
                lease,
                status="pending",
                error="No unambiguous MusicBrainz match",
                available_at=now + job_queue.NO_MATCH_RECHECK,
            )


recording_enrichment_queue = RecordingEnrichmentQueue()
