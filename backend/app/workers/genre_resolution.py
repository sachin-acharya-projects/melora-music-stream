"""Resolve artist genres queued by the stats endpoints (MusicBrainz, off-request)."""

from __future__ import annotations

from app.features.stats.genres import GenreService

BATCH_SIZE = 20


def run_once() -> bool:
    """Resolve one batch; True when the batch was full (more may be pending)."""
    return GenreService.resolve_pending(limit=BATCH_SIZE) >= BATCH_SIZE
