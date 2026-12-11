"""Lyrics providers: LRCLIB and YouTube timed-text captions.

These functions only talk to the providers and return raw payloads; parsing
into the app's lyric shape lives in ``app.features.songs.lyrics``.
"""

from __future__ import annotations

import logging
from typing import Any, cast

import httpx
import yt_dlp

from app.core.config import settings

logger = logging.getLogger(__name__)

TIMEOUT_SECONDS = 10


def fetch_lrclib(
    title: str, artist: str, duration: int | None
) -> dict[str, Any] | None:
    """LRCLIB ``/api/get`` payload, or None on any provider failure."""
    params: dict[str, str | int] = {"track_name": title, "artist_name": artist}
    if duration:
        params["duration"] = duration
    try:
        response = httpx.get(
            settings.LRCLIB_URL, params=params, timeout=TIMEOUT_SECONDS
        )
        response.raise_for_status()
        data = response.json()
    except (httpx.HTTPError, ValueError):
        logger.info("LRCLIB lookup failed for %r / %r", title, artist)
        return None
    return cast("dict[str, Any]", data) if isinstance(data, dict) else None


def fetch_caption_tracks(video_id: str) -> dict[str, list[dict[str, Any]]] | None:
    """Subtitle (or automatic caption) tracks for a YouTube video."""
    try:
        with yt_dlp.YoutubeDL(
            {"skip_download": True, "socket_timeout": TIMEOUT_SECONDS, "quiet": True}
        ) as ydl:
            info = ydl.extract_info(
                f"https://www.youtube.com/watch?v={video_id}", download=False
            )
    except yt_dlp.utils.YoutubeDLError:
        logger.info("Caption lookup failed for %s", video_id)
        return None
    if not isinstance(info, dict):
        return None
    captions = info.get("subtitles") or info.get("automatic_captions")
    return cast("dict[str, list[dict[str, Any]]] | None", captions)


def fetch_text(url: str) -> str | None:
    """GET a caption file body."""
    try:
        response = httpx.get(url, timeout=TIMEOUT_SECONDS)
        response.raise_for_status()
    except httpx.HTTPError:
        logger.info("Caption download failed for %s", url)
        return None
    return response.text
