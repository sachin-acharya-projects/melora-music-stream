"""A small, interruptible periodic loop shared by all workers."""

from __future__ import annotations

import logging
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    import threading
    from collections.abc import Callable

logger = logging.getLogger(__name__)

# Delay between cycles while a queue still has work left. Upstream rate limits
# are enforced by the integration clients, so this only yields the CPU.
BUSY_DELAY_SECONDS = 1.0


def run_periodic(
    name: str,
    cycle: Callable[[], bool],
    *,
    interval_seconds: float,
    stop: threading.Event,
) -> None:
    """Run ``cycle`` until ``stop`` is set.

    ``cycle`` returns True when more work is immediately available, in which
    case the next cycle starts after a short delay instead of the full
    interval. This is the single, documented error boundary for workers: a
    failing cycle is logged and retried on the next tick so one bad job never
    kills the process.
    """
    logger.info("Worker %s started (interval %ss)", name, interval_seconds)
    while not stop.is_set():
        more = False
        try:
            more = cycle()
        except Exception:  # boundary: one failing cycle must not kill the worker
            logger.exception("Worker %s cycle failed", name)
        stop.wait(BUSY_DELAY_SECONDS if more else interval_seconds)
    logger.info("Worker %s stopped", name)
