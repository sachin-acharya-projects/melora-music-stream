"""Google profile avatar download."""

from __future__ import annotations

import logging

import httpx

logger = logging.getLogger(__name__)

AVATAR_TIMEOUT_SECONDS = 10
AVATAR_MAX_BYTES = 2 * 1024 * 1024


def download_avatar(url: str) -> bytes | None:
    """Avatar bytes, or None when the download fails or is too large."""
    try:
        response = httpx.get(url, follow_redirects=True, timeout=AVATAR_TIMEOUT_SECONDS)
        response.raise_for_status()
    except httpx.HTTPError:
        logger.info("Avatar download failed for %s", url)
        return None
    if len(response.content) > AVATAR_MAX_BYTES:
        return None
    return response.content
