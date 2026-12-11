from typing import Any

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    SerializerFunctionWrapHandler,
    model_serializer,
)


class YouTubeArtistImport(BaseModel):
    channel_id: str = Field(min_length=1, max_length=100)
    name: str = Field(min_length=1, max_length=200)
    thumbnail: str | None = None


class ArtistMoreInfo(BaseModel):
    """YouTube channel details shown on the artist "About" panel."""

    description: str
    subscribers: int | None = None
    view_count: int | None = None
    video_count: int | None = None
    country: str | None = None
    is_verified: bool | None = None
    handle: str | None = None
    channel_url: str | None = None
    links: list[str] = []


class ArtistBase(BaseModel):
    """Fields shared by every serialized library artist."""

    id: str
    name: str
    slug: str
    thumbnail_url: str | None = None
    bio: str | None = None
    genres: list[str] = []
    monthly_listeners: int | None = None
    follower_count: int = 0
    is_following: bool = False
    is_enriched: bool = False
    entity_type: str = "unknown"
    identity_status: str = "unverified"
    identity_confidence: float | None = None
    is_from_youtube: bool = False


_OPTIONAL_LIST_KEYS = ("play_count", "reason")


class ArtistListItem(ArtistBase):
    """Slim artist for list/featured endpoints.

    ``play_count`` and ``reason`` are only emitted when set, exactly like the
    previous dict-based payloads.
    """

    play_count: int | None = None
    reason: str | None = None

    @model_serializer(mode="wrap")
    def _drop_unset_extras(
        self, handler: SerializerFunctionWrapHandler
    ) -> dict[str, Any]:
        data: dict[str, Any] = handler(self)
        for key in _OPTIONAL_LIST_KEYS:
            if data.get(key) is None:
                data.pop(key, None)
        return data


class ExternalArtistSuggestion(BaseModel):
    """A YouTube Music artist the user has not imported yet."""

    id: str
    name: str
    slug: str
    thumbnail_url: str | None = None
    bio: str | None = None
    genres: list[str] = []
    monthly_listeners: int | None = None
    follower_count: int = 0
    subscribers: int = 0
    is_following: bool = False
    is_enriched: bool = False
    is_from_youtube: bool = True
    is_external: bool = True
    reason: str


SuggestedArtist = ArtistListItem | ExternalArtistSuggestion


class ArtistOut(ArtistBase):
    """Full artist payload (admin views and the artist detail page)."""

    is_featured: bool = False
    is_published: bool = True
    more_info: ArtistMoreInfo | None = None


class ArtistSong(BaseModel):
    """A song row on an artist page (library song or channel upload)."""

    model_config = ConfigDict(extra="allow")

    id: str | None = None
    title: str | None = None
    uploader: str | None = None
    thumbnail: str | None = None
    duration: int | float | None = None
    created_at: str | None = None


class RecentlyPlayedSong(ArtistSong):
    played_at: str | None = None


class ArtistDetail(ArtistOut):
    songs: list[ArtistSong]


class ArtistAlbum(BaseModel):
    """An album (or channel playlist / "Singles" bucket) with its songs.

    Channel playlists carry their provider keys (``url``) through unchanged.
    """

    model_config = ConfigDict(extra="allow")

    id: str | None = None
    name: str
    cover_image_url: str | None = None
    songs: list[ArtistSong] = []


class ArtistAlbums(BaseModel):
    albums: list[ArtistAlbum]


class FeaturedSection(BaseModel):
    key: str
    title: str
    items: list[SuggestedArtist]


class FeaturedArtists(BaseModel):
    sections: list[FeaturedSection]


class FollowState(BaseModel):
    is_following: bool
    follower_count: int


class YouTubeChannelResult(BaseModel):
    channel_id: str
    name: str
    thumbnail: str | None = None
    subscribers: int | None = None
    url: str | None = None
    is_in_library: bool
    artist_slug: str | None = None


class YouTubeArtistImportResult(BaseModel):
    slug: str
    id: str
