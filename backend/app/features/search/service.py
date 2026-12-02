"""Grouped catalog search (YouTube Music first, plain YouTube as fallback)."""

from __future__ import annotations

import logging
from typing import TYPE_CHECKING, Any

from sqlalchemy.exc import SQLAlchemyError

from app.core.exceptions import UpstreamError
from app.features.search.schemas import SearchResults
from app.features.songs.schemas import SongOut
from app.integrations.youtube.ytdlp import YouTubeError, YoutubeService, youtube_service
from app.integrations.ytmusic.client import YTMusicService, ytmusic_service

if TYPE_CHECKING:
    from app.features.search.history_service import SearchHistoryService

logger = logging.getLogger(__name__)

_GROUP_KEYS = ("artists", "songs", "albums", "playlists", "videos")


class SearchFailedError(UpstreamError):
    default_detail = "Search is temporarily unavailable"


class SearchService:
    def __init__(
        self,
        *,
        history: SearchHistoryService | None = None,
        catalog: YTMusicService = ytmusic_service,
        youtube: YoutubeService = youtube_service,
    ) -> None:
        self.history = history
        self.catalog = catalog
        self.youtube = youtube

    def search(self, query: str, *, user_id: str | None) -> SearchResults:
        """Grouped results from YTMusic, falling back to plain YouTube."""
        results: dict[str, Any] = self.catalog.search_all(query)
        if not self._has_any_results(results):
            results = self._fallback(query)
        if user_id is not None and self.history is not None:
            try:
                self.history.record(user_id=user_id, query=query)
            except SQLAlchemyError:
                # History is best-effort and must never break search.
                self.history.db.rollback()
                logger.warning("Could not record search history", exc_info=True)
        return SearchResults.model_validate(results)

    def suggestions(self, query: str) -> list[str]:
        return self.catalog.search_suggestions(query)

    def tracks(self, playlist_id: str, *, limit: int) -> list[SongOut]:
        """Tracks for an album or playlist result (audio playlist or browse id)."""
        songs = self.catalog.playlist_songs(playlist_id, limit=limit)
        if not songs:
            songs = self.catalog.browse_album_songs(playlist_id, limit=limit)
        return [SongOut.model_validate(song) for song in songs]

    @staticmethod
    def _has_any_results(results: dict[str, Any]) -> bool:
        return results.get("top_result") is not None or any(
            results.get(key) for key in _GROUP_KEYS
        )

    def _fallback(self, query: str) -> dict[str, Any]:
        try:
            songs, served_from_cache = self.youtube.search_songs(query)
        except YouTubeError as exc:
            logger.warning("YouTube fallback search failed for %r", query)
            raise SearchFailedError from exc
        return {
            "top_result": None,
            "artists": [],
            "songs": songs,
            "albums": [],
            "playlists": [],
            "videos": [],
            "cached": served_from_cache,
        }
