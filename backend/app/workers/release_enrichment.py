"""Enrich known releases and their tracklists from MusicBrainz."""

from __future__ import annotations

from app.core.config import settings
from app.db.session import SessionLocal
from app.features.releases.queue import release_enrichment_queue


def run_once() -> bool:
    """Enqueue candidates and process a batch; True when more jobs are due."""
    with SessionLocal() as db:
        release_enrichment_queue.enqueue_candidates(
            db, limit=settings.RELEASE_ENRICHMENT_BATCH_SIZE
        )
        processed = 0
        while processed < settings.RELEASE_ENRICHMENT_JOBS_PER_CYCLE:
            if not release_enrichment_queue.process_one(db):
                return False
            processed += 1
    return True
