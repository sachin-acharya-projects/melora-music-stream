from typing import Any

from fastapi_pagination.cursor import CursorPage
from pydantic import BaseModel


class NotificationCursorPage(CursorPage[dict[str, Any]]):
    """Cursor page of notifications with an unread-count badge."""

    unread_count: int = 0


class SongResponse(BaseModel):
    """Normalized song/track as returned by search, recommendations, radio, and artist endpoints."""

    id: str
    title: str
    uploader: str | None = None
    thumbnail: str | None = None
    duration: int | None = None


class SongDetailResponse(SongResponse):
    """Extended song with library metadata."""

    is_featured: bool = False
    is_published: bool = True
    created_at: str | None = None


class ArtistResponse(BaseModel):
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
    is_from_youtube: bool = False


class ArtistSummaryResponse(BaseModel):
    """Lightweight artist for list views."""

    id: str
    name: str
    slug: str
    thumbnail_url: str | None = None
    follower_count: int = 0
    is_following: bool = False


class ArtistSearchResult(BaseModel):
    id: str
    name: str
    thumbnail: str


class PlaylistBaseResponse(BaseModel):
    id: str
    name: str
    created_at: str | None = None
    visibility: str
    description: str | None = None
    cover_image_url: str | None = None
    source_url: str | None = None
    follower_count: int = 0
    is_collaborative: bool = False
    is_owner: bool = False
    is_editor: bool = False
    is_following: bool = False


class PlaylistSummaryResponse(PlaylistBaseResponse):
    """Playlist with summary counts for list views."""

    song_count: int = 0
    total_duration: int = 0
    thumbnails: list[str] = []


class PlaylistOptionResponse(BaseModel):
    """Lightweight playlist option for dropdowns."""

    id: str
    name: str


class PlaylistCollaboratorResponse(BaseModel):
    user_id: str
    role: str
    username: str | None = None
    display_name: str | None = None
    avatar_url: str | None = None


class AlbumResponse(BaseModel):
    id: str | None = None
    name: str
    cover_image_url: str | None = None
    songs: list[SongResponse] = []


class AlbumSummaryResponse(BaseModel):
    id: str | None = None
    browse_id: str | None = None
    audio_playlist_id: str | None = None
    title: str
    artist_name: str | None = None
    thumbnail_url: str | None = None
    year: int | None = None


class FavoriteAlbumResponse(BaseModel):
    album: AlbumSummaryResponse
    favorited_at: str


class TopArtistResponse(BaseModel):
    name: str
    plays: int


class TopSongResponse(BaseModel):
    count: int
    song: SongResponse


class GenreStatResponse(BaseModel):
    name: str
    plays: int


class SearchArtistItem(BaseModel):
    id: str
    name: str
    thumbnail: str


class SearchAlbumItem(BaseModel):
    id: str
    title: str
    artists: list[str | None] = []
    year: str | None = None
    thumbnail: str
    audio_playlist_id: str | None = None


class SearchPlaylistItem(BaseModel):
    id: str
    title: str
    thumbnail: str
    song_count: int | None = None


class SearchResultResponse(BaseModel):
    top_result: dict[str, Any] | None = None
    artists: list[SearchArtistItem] = []
    songs: list[SongResponse] = []
    albums: list[SearchAlbumItem] = []
    playlists: list[SearchPlaylistItem] = []
    videos: list[SongResponse] = []
    cached: bool = False


class RadioMoodResponse(BaseModel):
    id: str
    label: str
    genres: list[str] = []


class RadioGenrePlaylist(BaseModel):
    id: str
    title: str
    thumbnail: str


class RadioGenreResponse(BaseModel):
    name: str
    playlists: list[RadioGenrePlaylist] = []


class RadioSeedResponse(BaseModel):
    genres: list[str] = []
    top_artists: list[TopArtistResponse] = []


class RadioResponse(BaseModel):
    seed_type: str
    seed_value: str
    count: int
    songs: list[SongResponse] = []


class UserSearchResult(BaseModel):
    id: str
    username: str
    display_name: str | None = None
    avatar_url: str | None = None


class ArtistRecentlyPlayedResponse(BaseModel):
    id: str
    title: str
    uploader: str | None = None
    thumbnail: str | None = None
    duration: int | None = None
    created_at: str | None = None
    played_at: str | None = None


class ArtistAlbumResponse(BaseModel):
    id: str | None = None
    name: str
    cover_image_url: str | None = None
    songs: list[SongResponse] = []
