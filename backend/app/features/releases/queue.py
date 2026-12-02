"""Database-backed queue for automatic canonical release enrichment.

Job states mirror the recording queue: ``pending``, ``processing``,
``completed``, ``conflict`` (parked, not retried) and ``failed``.
"""

from __future__ import annotations

import logging
from datetime import UTC, datetime
from typing import TYPE_CHECKING

from sqlalchemy.exc import IntegrityError, SQLAlchemyError

from app.core.config import settings
from app.db import job_queue
from app.db.job_queue import Lease, RetryPolicy
from app.features.recordings.service import MatchStatus
from app.features.releases.enrichment import ReleaseEnricher
from app.features.releases.models import (
    ReleaseEnrichmentJobModel,
    ReleaseIdentityModel,
    ReleaseModel,
    ReleaseTrackModel,
)
from app.integrations.musicbrainz.client import MusicBrainzError

if TYPE_CHECKING:
    from sqlalchemy.orm import Session

logger = logging.getLogger(__name__)

RETRYABLE_ERRORS = (MusicBrainzError, SQLAlchemyError, ValueError, TypeError)


def _retry_policy() -> RetryPolicy:
    return RetryPolicy(
        max_attempts=settings.RELEASE_ENRICHMENT_MAX_ATTEMPTS,
        base_seconds=settings.RELEASE_ENRICHMENT_RETRY_BASE_SECONDS,
        max_seconds=settings.RELEASE_ENRICHMENT_RETRY_MAX_SECONDS,
    )


class ReleaseEnrichmentQueue:
    """Idempotent enqueue/claim/retry operations for release tracklists."""

    @staticmethod
    def enqueue_candidates(db: Session, *, limit: int = 100) -> int:
        # Exclude, in SQL, releases that already have a job *and* releases
        # that are already resolved (MusicBrainz identity + tracklist).
        # Filtering resolved rows in Python after the LIMIT let a page of
        # resolved releases starve every older release forever.
        resolved = (
            db.query(ReleaseIdentityModel.id)
            .filter(
                ReleaseIdentityModel.release_id == ReleaseModel.id,
                ReleaseIdentityModel.provider == "musicbrainz",
                ReleaseIdentityModel.identity_type == "release_id",
            )
            .exists()
        )
        has_tracks = (
            db.query(ReleaseTrackModel.id)
            .filter(ReleaseTrackModel.release_id == ReleaseModel.id)
            .exists()
        )
        releases = (
            db.query(ReleaseModel)
            .outerjoin(
                ReleaseEnrichmentJobModel,
                ReleaseEnrichmentJobModel.release_id == ReleaseModel.id,
            )
            .filter(
                ReleaseEnrichmentJobModel.id.is_(None),
                ~(resolved & has_tracks),
            )
            .order_by(ReleaseModel.updated_at.desc())
            .limit(limit)
            .all()
        )
        queued = 0
        now = datetime.now(UTC)
        for release in releases:
            try:
                with db.begin_nested():
                    db.add(
                        ReleaseEnrichmentJobModel(
                            release_id=release.id,
                            status="pending",
                            attempts=0,
                            available_at=now,
                        )
                    )
                    db.flush()
                queued += 1
            except IntegrityError:
                # Another application instance may have queued this release.
                continue
        if queued:
            db.commit()
        return queued

    @staticmethod
    def process_one(db: Session) -> bool:
        """Process one due job. Returns False when the queue has nothing due."""
        now = datetime.now(UTC)
        lease = job_queue.claim_next(
            db, ReleaseEnrichmentJobModel, ReleaseEnrichmentJobModel.release_id, now
        )
        if lease is None:
            return False
        if isinstance(lease, Lease):
            ReleaseEnrichmentQueue._run(db, lease, now)
        return True

    @staticmethod
    def _run(db: Session, lease: Lease, now: datetime) -> None:
        model = ReleaseEnrichmentJobModel
        release = db.get(ReleaseModel, lease.target_id)
        if release is None:
            job_queue.delete_job(db, model, lease.job_id)
            return
        try:
            result = ReleaseEnricher(db).enrich(
                release, minimum_score=settings.MUSICBRAINZ_MIN_MATCH_SCORE
            )
        except RETRYABLE_ERRORS as exc:
            db.rollback()
            job_queue.record_failure(
                db, model, lease, now=now, exc=exc, policy=_retry_policy()
            )
            logger.warning(
                "Release enrichment failed for release %s",
                lease.target_id,
                exc_info=True,
            )
            return

        if result.status is MatchStatus.MATCHED and result.track_count > 0:
            job_queue.finish(db, model, lease, status="completed")
        elif result.status is MatchStatus.CONFLICT:
            # Retrying cannot resolve an identity owned by another release.
            job_queue.finish(
                db,
                model,
                lease,
                status="conflict",
                error="MusicBrainz release is assigned to another release",
            )
        else:
            # A clean miss or ambiguous match is not a transient failure.
            # Recheck periodically as MusicBrainz coverage can improve.
            job_queue.finish(
                db,
                model,
                lease,
                status="pending",
                error="No unambiguous MusicBrainz release with a tracklist",
                available_at=now + job_queue.NO_MATCH_RECHECK,
            )


release_enrichment_queue = ReleaseEnrichmentQueue()
