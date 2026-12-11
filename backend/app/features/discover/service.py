"""Aggregated discovery feed assembled from YTMusic sources.

Combines three global, non-personalized sections for the Home/Discover page:

- ``top_songs``: currently trending songs from the YTMusic explore feed.
- ``new_releases``: recently released albums, each with a playable song list.
- ``mood_playlists``: curated mood/genre playlists, each with a playable song
  list.

All data flows through the cached ``YTMusicService`` (24h TTL), so the feed
stays cheap after the first load. Every section degrades gracefully: a YTMusic
failure yields an empty list for that section rather than an error.
"""

from __future__ import annotations

import logging
from typing import Any

from app.features.discover.schemas import DiscoverAlbum, DiscoverFeed, DiscoverPlaylist
from app.features.songs.schemas import SongOut
from app.integrations.ytmusic.client import (
    YTMusicError,
    YTMusicService,
    ytmusic_service,
)

logger = logging.getLogger(__name__)

TOP_SONGS_LIMIT = 20
NEW_RELEASES_LIMIT = 6
MOOD_PLAYLISTS_LIMIT = 20
SECTION_SONGS_LIMIT = 8


class DiscoverService:
    """Build the global discovery feed."""

    def __init__(self, catalog: YTMusicService = ytmusic_service) -> None:
        self.catalog = catalog

    def get_feed(
        self,
        top_songs_limit: int | None = None,
        new_releases_limit: int | None = None,
        mood_playlists_limit: int | None = None,
    ) -> DiscoverFeed:
        """Assemble the discovery feed from cached YTMusic data.

        Section sizes are caller-controlled so clients can request a small
        preview for Home or a larger list for a dedicated browse page.
        """
        return DiscoverFeed(
            top_songs=self._top_songs(top_songs_limit or TOP_SONGS_LIMIT),
            new_releases=self._new_releases(new_releases_limit or NEW_RELEASES_LIMIT),
            mood_playlists=self._mood_playlists(
                mood_playlists_limit or MOOD_PLAYLISTS_LIMIT
            ),
        )

    def _top_songs(self, limit: int) -> list[SongOut]:
        try:
            songs = self.catalog.top_songs(limit)
        except YTMusicError:
            logger.warning("Discover top songs failed", exc_info=True)
            return []
        return [SongOut.model_validate(song) for song in songs]

    def _section_songs(self, playlist_id: str | None, *, album: bool) -> list[Any]:
        if not playlist_id:
            return []
        try:
            if album:
                return self.catalog.album_songs(playlist_id, SECTION_SONGS_LIMIT)
            return self.catalog.playlist_songs(playlist_id, SECTION_SONGS_LIMIT)
        except YTMusicError:
            logger.warning("Discover songs failed for %r", playlist_id, exc_info=True)
            return []

    def _new_releases(self, limit: int) -> list[DiscoverAlbum]:
        try:
            raw_albums = self.catalog.new_releases_albums(limit)
        except YTMusicError:
            logger.warning("Discover new releases failed", exc_info=True)
            return []
        return [
            DiscoverAlbum.model_validate(
                {
                    **album,
                    "songs": self._section_songs(
                        album.get("audio_playlist_id"), album=True
                    ),
                }
            )
            for album in raw_albums
        ]

    def _mood_playlists(self, limit: int) -> list[DiscoverPlaylist]:
        try:
            raw = self.catalog.curated_mood_playlists(limit)
        except YTMusicError:
            logger.warning("Discover mood playlists failed", exc_info=True)
            return []
        return [
            DiscoverPlaylist.model_validate(
                {
                    **playlist,
                    "songs": self._section_songs(
                        playlist.get("playlistId"), album=False
                    ),
                }
            )
            for playlist in raw
        ]
