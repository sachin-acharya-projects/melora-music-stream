"""Background enrichment of release tracklists from MusicBrainz.

Queue mechanics (job states, retries, no-match rechecks) live in
:mod:`app.db.enrichment_queue`; this module defines which releases qualify
and how one release is enriched.
"""

from __future__ import annotations

from typing import TYPE_CHECKING

from app.core.config import settings
from app.db.enrichment_queue import EnrichmentOutcome, EnrichmentQueue
from app.db.job_queue import RetryPolicy
from app.features.recordings.service import MatchStatus
from app.features.releases.enrichment import ReleaseEnricher
from app.features.releases.models import (
    ReleaseEnrichmentJobModel,
    ReleaseIdentityModel,
    ReleaseModel,
    ReleaseTrackModel,
)

if TYPE_CHECKING:
    from sqlalchemy.orm import Session


class ReleaseEnrichmentQueue(EnrichmentQueue):
    """Resolve releases to their MusicBrainz release and tracklist."""

    job_model = ReleaseEnrichmentJobModel
    target_model = ReleaseModel
    target_column = "release_id"
    label = "Release enrichment"
    target_noun = "release"
    conflict_error = "MusicBrainz release is assigned to another release"
    no_match_error = "No unambiguous MusicBrainz release with a tracklist"

    def candidate_ids(self, db: Session, limit: int) -> list[str]:
        # Resolved = has a MusicBrainz identity *and* a tracklist; excluded in
        # SQL before the LIMIT so resolved releases can't starve older ones.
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
        return [
            release_id
            for (release_id,) in db.query(ReleaseModel.id)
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
        ]

    def enrich(self, db: Session, target: ReleaseModel) -> EnrichmentOutcome:
        result = ReleaseEnricher(db).enrich(
            target, minimum_score=settings.MUSICBRAINZ_MIN_MATCH_SCORE
        )
        # A match without a tracklist is still unresolved: recheck later.
        if result.status is MatchStatus.MATCHED and result.track_count > 0:
            return EnrichmentOutcome("matched")
        if result.status is MatchStatus.CONFLICT:
            return EnrichmentOutcome("conflict")
        return EnrichmentOutcome("no_match")

    def retry_policy(self) -> RetryPolicy:
        return RetryPolicy(
            max_attempts=settings.RELEASE_ENRICHMENT_MAX_ATTEMPTS,
            base_seconds=settings.RELEASE_ENRICHMENT_RETRY_BASE_SECONDS,
            max_seconds=settings.RELEASE_ENRICHMENT_RETRY_MAX_SECONDS,
        )


release_enrichment_queue = ReleaseEnrichmentQueue()
