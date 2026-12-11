"""Entry point for the background worker process (``python -m app.workers``).

Runs the release refresh and both MusicBrainz enrichment queues in plain
threads, outside the API event loop. Migrations are owned by the API process;
the worker waits (with backoff) until the database schema is reachable.
"""

from __future__ import annotations

import logging
import signal
import threading
import time
from typing import TYPE_CHECKING

from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app.core.config import ensure_data_dirs, settings
from app.core.logging import setup_logging

# Register every ORM model before any query runs. Models reference each other
# by name (relationship("PlaylistModel")), which only resolves once the target
# module is imported; each process entry point must do this explicitly.
from app.db import registry  # noqa: F401
from app.db.session import SessionLocal
from app.workers import (
    genre_resolution,
    recording_enrichment,
    release_enrichment,
    release_refresh,
)
from app.workers.loop import run_periodic

if TYPE_CHECKING:
    from types import FrameType

logger = logging.getLogger(__name__)

# A table created by the latest migrations the workers depend on.
_SCHEMA_PROBE = "SELECT 1 FROM release_enrichment_jobs LIMIT 1"


def wait_for_database(stop: threading.Event, *, max_wait_seconds: float) -> bool:
    """Block until the schema is queryable; exponential backoff, capped at 30s."""
    delay = 1.0
    deadline = time.monotonic() + max_wait_seconds
    while not stop.is_set():
        try:
            with SessionLocal() as db:
                db.execute(text(_SCHEMA_PROBE))
        except SQLAlchemyError:
            if time.monotonic() >= deadline:
                logger.exception("Database not ready after %ss", max_wait_seconds)
                return False
            logger.info("Database not ready yet; retrying in %.0fs", delay)
            stop.wait(delay)
            delay = min(delay * 2, 30.0)
        else:
            return True
    return False


def start_worker_threads(stop: threading.Event) -> list[threading.Thread]:
    """Start one daemon thread per worker loop."""
    jobs = (
        (
            "release-refresh",
            release_refresh.run_once,
            settings.NOTIFICATIONS_REFRESH_SECONDS,
        ),
        (
            "recording-enrichment",
            recording_enrichment.run_once,
            settings.RECORDING_ENRICHMENT_REFRESH_SECONDS,
        ),
        (
            "release-enrichment",
            release_enrichment.run_once,
            settings.RELEASE_ENRICHMENT_REFRESH_SECONDS,
        ),
        (
            "genre-resolution",
            genre_resolution.run_once,
            settings.GENRE_RESOLUTION_REFRESH_SECONDS,
        ),
    )
    threads: list[threading.Thread] = []
    for name, cycle, interval in jobs:
        thread = threading.Thread(
            target=run_periodic,
            name=name,
            args=(name, cycle),
            kwargs={"interval_seconds": interval, "stop": stop},
            daemon=True,
        )
        thread.start()
        threads.append(thread)
    return threads


def main() -> None:
    setup_logging()
    ensure_data_dirs()
    stop = threading.Event()

    def _handle_signal(signum: int, _frame: FrameType | None) -> None:
        logger.info("Received signal %s; stopping workers", signum)
        stop.set()

    signal.signal(signal.SIGTERM, _handle_signal)
    signal.signal(signal.SIGINT, _handle_signal)

    if not wait_for_database(
        stop, max_wait_seconds=settings.WORKER_STARTUP_MAX_WAIT_SECONDS
    ):
        raise SystemExit(1)

    threads = start_worker_threads(stop)
    while not stop.is_set():
        stop.wait(1.0)
    for thread in threads:
        thread.join(timeout=10)
