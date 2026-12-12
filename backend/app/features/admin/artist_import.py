"""Batch import of artists (names, channel ids or channel URLs) for admins."""

from __future__ import annotations

import logging
import re
from concurrent.futures import ThreadPoolExecutor
from typing import TYPE_CHECKING

from app.core.config import settings
from app.core.messages import Messages
from app.db.session import SessionLocal
from app.features.admin.schemas import BatchImportItem, BatchImportResult
from app.features.artists.channels import normalize_channel_id
from app.features.artists.repository import ArtistRepository
from app.features.artists.schemas import YouTubeArtistImport
from app.features.artists.youtube_import import (
    NotAMusicArtistError,
    YouTubeArtistService,
)
from app.integrations.youtube.ytdlp import YouTubeError, YoutubeService, youtube_service

if TYPE_CHECKING:
    from collections.abc import Callable

    from sqlalchemy.orm import Session

logger = logging.getLogger(__name__)


class BatchArtistImporter:
    """Import several artists concurrently, one DB session per item.

    Each import makes several YouTube calls, so items run on a bounded pool
    (``ARTIST_IMPORT_MAX_WORKERS``); SQLite WAL keeps concurrent sessions safe.
    This pool is separate from the artists feature's leaf fan-out pool, which
    each import uses internally, so nested submissions cannot deadlock.
    """

    def __init__(
        self,
        *,
        session_factory: Callable[[], Session] | None = None,
        youtube: YoutubeService = youtube_service,
    ) -> None:
        self._session_factory = session_factory
        self.youtube = youtube

    def _new_session(self) -> Session:
        return (self._session_factory or SessionLocal)()

    def batch_import(
        self, items: list[str], *, thumbnail: str | None = None
    ) -> BatchImportResult:
        workers = max(1, min(settings.ARTIST_IMPORT_MAX_WORKERS, len(items)))
        with ThreadPoolExecutor(max_workers=workers) as pool:
            results = list(
                pool.map(lambda item: self.import_one(item, thumbnail=thumbnail), items)
            )
        return BatchImportResult(
            total=len(results),
            imported=sum(1 for r in results if r.status == "imported"),
            already_exists=sum(1 for r in results if r.status == "already_exists"),
            failed=sum(1 for r in results if r.status == "failed"),
            items=results,
        )

    def import_one(self, item: str, *, thumbnail: str | None) -> BatchImportItem:
        db = self._new_session()
        try:
            channel_id, name = self.resolve_channel(item)
            if not channel_id:
                return BatchImportItem(
                    input=item,
                    status="failed",
                    message="Could not resolve the artist on YouTube",
                )
            existing = ArtistRepository(db).get_by_youtube_channel_id(channel_id)
            if existing is not None:
                return BatchImportItem(
                    input=item,
                    status="already_exists",
                    name=existing.name,
                    channel_id=channel_id,
                )
            YouTubeArtistService(db, youtube=self.youtube).import_artist(
                YouTubeArtistImport(
                    channel_id=channel_id, name=name, thumbnail=thumbnail
                )
            )
        except NotAMusicArtistError:
            db.rollback()
            return BatchImportItem(
                input=item,
                status="failed",
                channel_id=channel_id,
                message=Messages.NOT_A_MUSIC_ARTIST,
            )
        except Exception:  # boundary: one bad item must not abort the whole batch
            db.rollback()
            logger.warning("Batch artist import failed for %r", item, exc_info=True)
            return BatchImportItem(input=item, status="failed", message="Import failed")
        else:
            return BatchImportItem(
                input=item, status="imported", name=name, channel_id=channel_id
            )
        finally:
            db.close()

    def resolve_channel(self, item: str) -> tuple[str | None, str]:
        """Map an artist input (name, channel id, or URL) to (channel_id, name)."""
        text = item.strip()
        if not text:
            return None, ""

        channel_id = normalize_channel_id(text)
        if channel_id:
            name = ""
            try:
                name = self.youtube.get_channel_metadata(channel_id).get("name") or ""
            except YouTubeError:
                logger.warning(
                    "Failed to resolve channel name for %s", channel_id, exc_info=True
                )
            if name:
                return channel_id, name
            return None, ""

        query = text
        if "youtube.com" in query:
            handle = re.search(r"@([^/\s]+)", query)
            if handle:
                query = handle.group(1)
            else:
                channel_match = re.search(r"/channel/([^/\s]+)", query)
                if channel_match:
                    query = channel_match.group(1)
        try:
            channels = self.youtube.search_artists(query, limit=1)
        except YouTubeError:
            logger.warning("Artist search failed for %r", query, exc_info=True)
            return None, ""
        if not channels:
            return None, ""
        return channels[0].get("channel_id"), channels[0].get(
            "name"
        ) or "Unknown Artist"
