"""Audio streaming URLs, MP3 downloads and the thumbnail proxy."""

from __future__ import annotations

import logging
import re
from dataclasses import dataclass
from pathlib import Path

from app.core.config import settings
from app.core.exceptions import (
    BadRequestError,
    RateLimitedError,
    UpstreamError,
)
from app.core.rate_limit import MemoryRateLimiter, rate_limiter
from app.features.media.downloads import prune_downloads
from app.features.media.schemas import StreamInfo
from app.integrations.thumbnails import (
    DisallowedThumbnailHostError,
    ThumbnailService,
    thumbnail_service,
)
from app.integrations.youtube.ytdlp import YouTubeError, YoutubeService, youtube_service

logger = logging.getLogger(__name__)

# YouTube video ids; anything else (URLs, paths) is rejected before yt-dlp
# sees it, so these endpoints can't be used to fetch arbitrary URLs.
VIDEO_ID = re.compile(r"^[A-Za-z0-9_-]{11}$")
_UNSAFE_FILENAME = re.compile(r'[\\/:*?"<>|\x00-\x1f]+')
HOUR_SECONDS = 3600


class InvalidVideoIdError(BadRequestError):
    default_detail = "Invalid video id"


class StreamUnavailableError(UpstreamError):
    default_detail = "Could not resolve the audio stream"


class DownloadFailedError(UpstreamError):
    default_detail = "Could not download the song"


class DownloadQuotaExceededError(RateLimitedError):
    default_detail = "Download limit reached. Try again later."


class ThumbnailFetchError(UpstreamError):
    default_detail = "Could not fetch thumbnail"


@dataclass(frozen=True)
class DownloadedFile:
    path: Path
    filename: str


class MediaService:
    def __init__(
        self,
        *,
        youtube: YoutubeService = youtube_service,
        thumbnails: ThumbnailService = thumbnail_service,
        limiter: MemoryRateLimiter = rate_limiter,
    ) -> None:
        self.youtube = youtube
        self.thumbnails = thumbnails
        self.limiter = limiter

    @staticmethod
    def _check_video_id(video_id: str) -> None:
        if not VIDEO_ID.fullmatch(video_id):
            raise InvalidVideoIdError

    def stream(self, video_id: str) -> StreamInfo:
        self._check_video_id(video_id)
        try:
            info = self.youtube.get_stream_info(video_id)
        except (YouTubeError, KeyError) as exc:
            raise StreamUnavailableError from exc
        return StreamInfo.model_validate(info)

    def download(self, video_id: str, *, user_id: str) -> DownloadedFile:
        """Download as MP3, enforcing a per-user hourly quota and disk bounds."""
        self._check_video_id(video_id)
        if not self.limiter.allow(
            f"download:{user_id}", settings.DOWNLOADS_PER_USER_PER_HOUR, HOUR_SECONDS
        ):
            raise DownloadQuotaExceededError
        prune_downloads(
            Path(settings.DOWNLOADS_DIR),
            max_files=settings.DOWNLOADS_MAX_FILES,
            max_age_seconds=settings.DOWNLOADS_MAX_AGE_HOURS * HOUR_SECONDS,
        )
        try:
            result = self.youtube.download_song(video_id)
        except YouTubeError as exc:
            raise DownloadFailedError from exc
        title = _UNSAFE_FILENAME.sub("_", str(result.get("title") or video_id)).strip()
        return DownloadedFile(
            path=Path(result["filename"]), filename=f"{title or video_id}.mp3"
        )

    def thumbnail(self, url: str) -> tuple[Path, str]:
        try:
            result = self.thumbnails.resolve(url)
        except DisallowedThumbnailHostError as exc:
            raise BadRequestError(str(exc)) from exc
        if result is None:
            raise ThumbnailFetchError
        return result
