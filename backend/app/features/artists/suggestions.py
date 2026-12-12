"""Suggested / related artists and the Browse Artists featured sections."""

from __future__ import annotations

import logging
import time
from dataclasses import dataclass, field
from typing import TYPE_CHECKING, Any

from app.core.config import settings
from app.core.pagination import Page, slice_page
from app.features.artists.catalog import (
    ArtistCatalogService,
    serialize_artist_list_item,
    slugify,
)
from app.features.artists.fanout import fan_out
from app.features.artists.repository import ArtistRepository, FeaturedOrder
from app.features.artists.schemas import (
    ArtistListItem,
    ExternalArtistSuggestion,
    FeaturedArtists,
    FeaturedSection,
    SuggestedArtist,
)
from app.features.stats.service import StatsService
from app.integrations.ytmusic.client import (
    YTMusicError,
    YTMusicService,
    best_thumbnail,
    ytmusic_service,
)

if TYPE_CHECKING:
    from sqlalchemy.orm import Session

    from app.features.users.models import UserModel

logger = logging.getLogger(__name__)

# Per-user in-memory suggestion cache: user_id -> (expiry timestamp, items).
_SUGGESTIONS_CACHE: dict[str, tuple[float, list[SuggestedArtist]]] = {}


@dataclass
class _Candidate:
    name: str
    channel_id: str
    thumbnail_url: str | None
    subscribers: int
    sources: list[str] = field(default_factory=list)


def parse_subscriber_count(value: Any) -> int:  # noqa: ANN401
    """Parse a subscriber count like "1.42M" into an integer."""
    if isinstance(value, (int, float)):
        return int(value)
    if not isinstance(value, str):
        return 0
    text = value.replace(",", "").strip()
    multiplier = 1
    if text.endswith(("M", "m")):
        multiplier = 1_000_000
        text = text[:-1]
    elif text.endswith(("K", "k")):
        multiplier = 1_000
        text = text[:-1]
    try:
        return int(float(text) * multiplier)
    except ValueError:
        return 0


class ArtistSuggestionService:
    def __init__(
        self,
        db: Session,
        *,
        repository: ArtistRepository | None = None,
        catalog: ArtistCatalogService | None = None,
        stats: StatsService | None = None,
        ytmusic: YTMusicService = ytmusic_service,
    ) -> None:
        self.db = db
        self.artists = repository or ArtistRepository(db)
        self.stats = stats or StatsService(db)
        self.catalog = catalog or ArtistCatalogService(
            db, repository=self.artists, stats=self.stats
        )
        self.ytmusic = ytmusic

    # -- featured carousel ---------------------------------------------------
    def get_featured_artists(self, user: UserModel) -> FeaturedArtists:
        """Build the Browse Artists featured carousel sections.

        Returns labeled sections: Suggested for You (related-artist picks
        based on listening history), Popular (by monthly listeners), the
        user's Top Artists, Most Followed, and Recently Added.
        """
        sections: list[FeaturedSection] = []

        def add_section(key: str, title: str, items: list[SuggestedArtist]) -> None:
            if items:
                sections.append(FeaturedSection(key=key, title=title, items=items))

        def registered(order: FeaturedOrder) -> list[SuggestedArtist]:
            return [
                serialize_artist_list_item(artist, current_user_id=user.id)
                for artist in self.artists.featured_registered(
                    user.id, order=order, limit=settings.ARTIST_FEATURED_SECTION_LIMIT
                )
            ]

        add_section("suggested", "Suggested for You", self._suggested_artists(user.id))
        add_section("popular", "Popular", registered("popular"))
        add_section(
            "top",
            "Your Top Artists",
            [
                serialize_artist_list_item(
                    artist, current_user_id=user.id, play_count=plays
                )
                for artist, plays in self.catalog.top_registered_artists(
                    user.id, limit=settings.ARTIST_TOP_SONGS_LIMIT
                )
            ],
        )
        add_section("most_followed", "Most Followed", registered("most_followed"))
        add_section("recent", "Recently Added", registered("recent"))
        return FeaturedArtists(sections=sections)

    # -- suggestions ---------------------------------------------------------
    def get_suggested_artists(
        self, user_id: str, *, page: int = 1, page_size: int = 20
    ) -> Page[SuggestedArtist]:
        """Return a page of suggested artists for the user."""
        items = self._suggested_artists(user_id, limit=settings.ARTIST_SUGGESTIONS_MAX)
        return Page(total=len(items), items=slice_page(items, page, page_size))

    def _suggested_artists(
        self, user_id: str, *, limit: int = settings.ARTIST_FEATURED_SECTION_LIMIT
    ) -> list[SuggestedArtist]:
        """Artist picks based on the user's listening history.

        Primary source is YouTube Music "fans might also like" for the user's
        most-played artists. Falls back to genre overlap over the local
        library when the network source is unavailable. The full ranked list
        is cached per user so the featured carousel and a "View All" page
        share a single fetch, and each call returns up to ``limit`` items.
        """
        cached = _SUGGESTIONS_CACHE.get(user_id)
        if cached is not None:
            expiry, items = cached
            if time.monotonic() < expiry:
                filtered = self._exclude_imported_youtube_suggestions(items)
                if len(filtered) != len(items):
                    _SUGGESTIONS_CACHE[user_id] = (expiry, filtered)
                return filtered[:limit]

        items = list(self._discover_related_artists(user_id))
        if not items:
            items = list(self._genre_based_suggestions(user_id))

        items = self._exclude_imported_youtube_suggestions(items)
        ttl = (
            settings.ARTIST_SUGGESTIONS_TTL_SECONDS
            if items
            else settings.ARTIST_SUGGESTIONS_RETRY_SECONDS
        )
        _SUGGESTIONS_CACHE[user_id] = (time.monotonic() + ttl, items)
        return items[:limit]

    def _exclude_imported_youtube_suggestions(
        self, items: list[SuggestedArtist]
    ) -> list[SuggestedArtist]:
        """Remove YouTube recommendations whose channels are already imported."""
        channel_ids = {
            item.id for item in items if isinstance(item, ExternalArtistSuggestion)
        }
        if not channel_ids:
            return items
        imported = self.artists.imported_channel_ids(channel_ids)
        if not imported:
            return items
        return [
            item
            for item in items
            if not (isinstance(item, ExternalArtistSuggestion) and item.id in imported)
        ]

    def _related_for(self, artist_name: str) -> list[dict[str, Any]]:
        """YTMusic "fans might also like" entries for one artist name."""
        try:
            results = self.ytmusic.search_raw(
                artist_name, result_filter="artists", limit=1
            )
            if not results or not results[0].get("browseId"):
                return []
            info = self.ytmusic.get_artist(results[0]["browseId"])
        except YTMusicError:
            logger.info("Related-artist lookup failed for %r", artist_name)
            return []
        return list(info.get("related", {}).get("results", []))

    def _discover_related_artists(self, user_id: str) -> list[ExternalArtistSuggestion]:
        """Fetch "fans might also like" artists from YouTube Music."""
        top = self.stats.get_top_artists(
            user_id=user_id, limit=settings.ARTIST_SUGGESTIONS_TOP_ARTISTS
        )
        top_names = [entry.name for entry in top if entry.name]
        if not top_names:
            return []

        known_names = {name.lower() for name in self.artists.all_names()}
        known_names.update(name.lower() for name in top_names)

        # Provider calls run on the shared pool; results merge on this thread.
        candidates: dict[str, _Candidate] = {}
        for artist_name, related_items in zip(
            top_names, fan_out(self._related_for, top_names), strict=True
        ):
            for related in related_items:
                title = related.get("title")
                channel_id = related.get("browseId")
                if not title or not channel_id or title.lower() in known_names:
                    continue
                candidate = candidates.get(channel_id)
                if candidate is None:
                    thumbnails = related.get("thumbnails") or []
                    candidate = candidates[channel_id] = _Candidate(
                        name=title,
                        channel_id=channel_id,
                        thumbnail_url=best_thumbnail(thumbnails) or None,
                        subscribers=parse_subscriber_count(related.get("subscribers")),
                    )
                if artist_name not in candidate.sources:
                    candidate.sources.append(artist_name)

        ranked = sorted(
            candidates.values(),
            key=lambda c: (len(c.sources), c.subscribers),
            reverse=True,
        )
        return [
            ExternalArtistSuggestion(
                id=candidate.channel_id,
                name=candidate.name,
                slug=slugify(candidate.name),
                thumbnail_url=candidate.thumbnail_url,
                subscribers=candidate.subscribers,
                reason=f"Because you listen to {candidate.sources[0]}",
            )
            for candidate in ranked[: settings.ARTIST_SUGGESTIONS_MAX]
        ]

    def _genre_based_suggestions(self, user_id: str) -> list[ArtistListItem]:
        """Rank unplayed library artists by weighted genre overlap."""
        genre_plays = {
            entry.name: entry.plays for entry in self.stats.get_genres(user_id=user_id)
        }
        if not genre_plays:
            return []

        known_ids = self.artists.played_artist_ids(
            user_id
        ) | self.artists.followed_artist_ids(user_id)

        scored: list[tuple[int, int, Any, str]] = []
        for artist in self.artists.published():
            if artist.id in known_ids:
                continue
            overlaps = [
                (genre_plays[genre], genre)
                for genre in artist.genres or []
                if genre in genre_plays
            ]
            if not overlaps:
                continue
            overlaps.sort(reverse=True)
            score = sum(plays for plays, _ in overlaps)
            scored.append(
                (score, artist.monthly_listeners or 0, artist, overlaps[0][1])
            )

        scored.sort(key=lambda item: (item[0], item[1]), reverse=True)
        return [
            serialize_artist_list_item(
                artist,
                current_user_id=user_id,
                reason=f"Because you listen to {genre}",
            )
            for _, _, artist, genre in scored[: settings.ARTIST_SUGGESTIONS_MAX]
        ]
