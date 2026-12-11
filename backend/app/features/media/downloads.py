"""Bounded on-disk store for downloaded MP3s."""

from __future__ import annotations

import logging
import time
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from pathlib import Path

logger = logging.getLogger(__name__)


def prune_downloads(directory: Path, *, max_files: int, max_age_seconds: float) -> int:
    """Delete expired files, then the oldest ones beyond ``max_files``.

    Returns the number of files removed. Missing directories are fine.
    """
    if not directory.is_dir():
        return 0
    files = sorted(
        (path for path in directory.iterdir() if path.is_file()),
        key=lambda path: path.stat().st_mtime,
    )
    now = time.time()
    removed = 0
    keep: list[Path] = []
    for path in files:
        if now - path.stat().st_mtime > max_age_seconds:
            removed += _unlink(path)
        else:
            keep.append(path)
    overflow = len(keep) - max_files
    for path in keep[: max(overflow, 0)]:
        removed += _unlink(path)
    return removed


def _unlink(path: Path) -> int:
    try:
        path.unlink(missing_ok=True)
    except OSError:
        logger.warning("Could not delete download %s", path, exc_info=True)
        return 0
    return 1
