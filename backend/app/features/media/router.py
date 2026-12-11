"""Streaming, downloads and the thumbnail proxy (mounted at the API root)."""

from typing import Annotated

from fastapi import APIRouter, Depends
from fastapi.responses import FileResponse

from app.api.deps import CurrentUser
from app.features.media.schemas import StreamInfo
from app.features.media.service import MediaService
from app.integrations.thumbnails import CACHE_CONTROL

router = APIRouter()


def get_media_service() -> MediaService:
    return MediaService()


MediaServiceDep = Annotated[MediaService, Depends(get_media_service)]


@router.get("/stream/{video_id}")
def stream(video_id: str, service: MediaServiceDep, _user: CurrentUser) -> StreamInfo:
    """Resolve a playable audio URL. Requires authentication."""
    return service.stream(video_id)


@router.get("/download/{video_id}", response_class=FileResponse)
def download(
    video_id: str, service: MediaServiceDep, user: CurrentUser
) -> FileResponse:
    """Download a song as MP3. Requires authentication; quota-limited per user."""
    result = service.download(video_id, user_id=user.id)
    return FileResponse(result.path, filename=result.filename, media_type="audio/mpeg")


@router.get("/thumbnail", response_class=FileResponse)
def thumbnail(url: str, service: MediaServiceDep) -> FileResponse:
    """Proxy a Google-hosted image through the backend with a disk cache.

    Serving through this endpoint keeps browser requests local and makes Google
    see only one request per unique image, cached immutably on disk.
    """
    path, content_type = service.thumbnail(url)
    return FileResponse(
        path, media_type=content_type, headers={"Cache-Control": CACHE_CONTROL}
    )
