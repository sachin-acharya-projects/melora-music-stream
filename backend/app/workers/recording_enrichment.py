"""Discover and enrich provisional recordings from MusicBrainz."""

from __future__ import annotations

from typing import TYPE_CHECKING

from app.core.config import settings
from app.db.session import SessionLocal
from app.features.recordings.queue import recording_enrichment_queue

if TYPE_CHECKING:
    from collections.abc import Callable

    from sqlalchemy.orm import Session


def run_once(session_factory: Callable[[], Session] = SessionLocal) -> bool:
    """Enqueue candidates and process a batch; True when more jobs are due.

    The MusicBrainz client enforces the provider's 1 req/s limit, so a batch
    simply runs as fast as that gate allows instead of one job per interval.
    """
    with session_factory() as db:
        recording_enrichment_queue.enqueue_candidates(
            db, limit=settings.RECORDING_ENRICHMENT_BATCH_SIZE
        )
        processed = 0
        while processed < settings.RECORDING_ENRICHMENT_JOBS_PER_CYCLE:
            if not recording_enrichment_queue.process_one(db):
                return False
            processed += 1
    return True
