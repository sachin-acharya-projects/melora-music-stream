"""Admin endpoints: settings, dashboard, catalog and user management."""

from typing import Annotated

from fastapi import APIRouter, Depends, Query

from app.api.deps import CurrentUser, SessionDep, require_admin
from app.core.pagination import Page
from app.features.admin.artist_import import BatchArtistImporter
from app.features.admin.schemas import (
    AdminDashboardResponse,
    AdminSettingsResponse,
    AdminSettingsUpdate,
    AdminUser,
    ArtistUpdate,
    BatchArtistImportRequest,
    BatchImportResult,
    DeletedResponse,
    ImportedSong,
    PlaylistImportRequest,
    PlaylistImportResult,
    SongImportRequest,
    SongUpdate,
    UserAdminUpdate,
)
from app.features.admin.service import AdminService
from app.features.admin.settings_service import AdminSettingsService
from app.features.artists.schemas import ArtistOut
from app.features.songs.schemas import LibrarySong

router = APIRouter()


def get_admin_service(db: SessionDep) -> AdminService:
    return AdminService(db)


def get_settings_service(db: SessionDep) -> AdminSettingsService:
    return AdminSettingsService(db)


def get_batch_importer() -> BatchArtistImporter:
    return BatchArtistImporter()


AdminServiceDep = Annotated[AdminService, Depends(get_admin_service)]
SettingsServiceDep = Annotated[AdminSettingsService, Depends(get_settings_service)]
BatchImporterDep = Annotated[BatchArtistImporter, Depends(get_batch_importer)]
RequireAdmin = Annotated[None, Depends(require_admin)]


@router.get("/settings")
def get_admin_settings(
    service: SettingsServiceDep, _: RequireAdmin
) -> AdminSettingsResponse:
    """Get current application settings."""
    return service.get_settings()


@router.patch("/settings")
def update_admin_settings(
    update: AdminSettingsUpdate, service: SettingsServiceDep, _: RequireAdmin
) -> AdminSettingsResponse:
    """Update application settings."""
    return service.update_settings(update)


@router.get("/dashboard")
def get_dashboard(service: AdminServiceDep, _: RequireAdmin) -> AdminDashboardResponse:
    """Global catalog and activity metrics for the admin dashboard."""
    return service.dashboard()


# ------------------------------------------------------------------ #
# Artists
# ------------------------------------------------------------------ #
@router.get("/artists")
def list_artists(
    service: AdminServiceDep,
    _: RequireAdmin,
    search: Annotated[str | None, Query(max_length=100)] = None,
    sort_by: Annotated[
        str,
        Query(pattern="^(name|follower_count|monthly_listeners|created_at|plays)$"),
    ] = "created_at",
    order: Annotated[str, Query(pattern="^(asc|desc)$")] = "desc",
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(ge=1, le=500)] = 50,
    source: Annotated[str | None, Query(pattern="^(youtube|platform)$")] = None,
    published: Annotated[bool | None, Query()] = None,
) -> Page[ArtistOut]:
    """All artists in the catalog, including hidden ones."""
    return service.list_artists(
        search=search,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
        source=source,
        published=published,
    )


@router.patch("/artists/{artist_id}")
def update_artist(
    artist_id: str, update: ArtistUpdate, service: AdminServiceDep, _: RequireAdmin
) -> ArtistOut:
    """Edit artist metadata."""
    return service.update_artist(artist_id, update)


@router.post("/artists/{artist_id}/feature")
def feature_artist(
    artist_id: str, service: AdminServiceDep, _: RequireAdmin
) -> ArtistOut:
    """Mark an artist as featured."""
    return service.set_artist_featured(artist_id, featured=True)


@router.post("/artists/{artist_id}/unfeature")
def unfeature_artist(
    artist_id: str, service: AdminServiceDep, _: RequireAdmin
) -> ArtistOut:
    """Remove the featured mark from an artist."""
    return service.set_artist_featured(artist_id, featured=False)


@router.post("/artists/{artist_id}/publish")
def publish_artist(
    artist_id: str, service: AdminServiceDep, _: RequireAdmin
) -> ArtistOut:
    """Publish an artist to the user-facing catalog."""
    return service.set_artist_published(artist_id, published=True)


@router.post("/artists/{artist_id}/hide")
def hide_artist(artist_id: str, service: AdminServiceDep, _: RequireAdmin) -> ArtistOut:
    """Hide an artist from the user-facing catalog."""
    return service.set_artist_published(artist_id, published=False)


@router.delete("/artists/{artist_id}")
def delete_artist(
    artist_id: str, service: AdminServiceDep, _: RequireAdmin
) -> DeletedResponse:
    """Delete an artist and its releases/relations."""
    return service.delete_artist(artist_id)


@router.post("/artists/batch-import")
def batch_import_artists(
    data: BatchArtistImportRequest, importer: BatchImporterDep, _: RequireAdmin
) -> BatchImportResult:
    """Import several artists at once from names, channel ids, or URLs."""
    return importer.batch_import(data.items, thumbnail=data.thumbnail)


# ------------------------------------------------------------------ #
# Songs
# ------------------------------------------------------------------ #
@router.get("/songs")
def list_songs(
    service: AdminServiceDep,
    _: RequireAdmin,
    search: Annotated[str | None, Query(max_length=100)] = None,
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(ge=1, le=500)] = 50,
    published: Annotated[bool | None, Query()] = None,
) -> Page[LibrarySong]:
    """All songs in the catalog, including hidden ones."""
    return service.list_songs(
        search=search, page=page, page_size=page_size, published=published
    )


@router.post("/songs/import")
def import_song(
    data: SongImportRequest, service: AdminServiceDep, _: RequireAdmin
) -> ImportedSong:
    """Import a song into the catalog from a YouTube id or URL."""
    return service.import_song(data)


@router.patch("/songs/{song_id}")
def update_song(
    song_id: str, update: SongUpdate, service: AdminServiceDep, _: RequireAdmin
) -> LibrarySong:
    """Edit song metadata."""
    return service.update_song(song_id, update)


@router.post("/songs/{song_id}/feature")
def feature_song(
    song_id: str, service: AdminServiceDep, _: RequireAdmin
) -> LibrarySong:
    """Mark a song as featured."""
    return service.set_song_featured(song_id, featured=True)


@router.post("/songs/{song_id}/unfeature")
def unfeature_song(
    song_id: str, service: AdminServiceDep, _: RequireAdmin
) -> LibrarySong:
    """Remove the featured mark from a song."""
    return service.set_song_featured(song_id, featured=False)


@router.post("/songs/{song_id}/publish")
def publish_song(
    song_id: str, service: AdminServiceDep, _: RequireAdmin
) -> LibrarySong:
    """Publish a song to the user-facing catalog."""
    return service.set_song_published(song_id, published=True)


@router.post("/songs/{song_id}/hide")
def hide_song(song_id: str, service: AdminServiceDep, _: RequireAdmin) -> LibrarySong:
    """Hide a song from the user-facing catalog."""
    return service.set_song_published(song_id, published=False)


@router.delete("/songs/{song_id}")
def delete_song(
    song_id: str, service: AdminServiceDep, _: RequireAdmin
) -> DeletedResponse:
    """Delete a song from the catalog."""
    return service.delete_song(song_id)


# ------------------------------------------------------------------ #
# Playlist -> catalog import
# ------------------------------------------------------------------ #
@router.post("/playlists/import")
def import_playlist(
    data: PlaylistImportRequest, service: AdminServiceDep, _: RequireAdmin
) -> PlaylistImportResult:
    """Import every song from a YouTube playlist into the catalog."""
    return service.import_playlist(data)


# ------------------------------------------------------------------ #
# Users
# ------------------------------------------------------------------ #
@router.get("/users")
def list_users(
    service: AdminServiceDep,
    _: RequireAdmin,
    search: Annotated[str | None, Query(max_length=100)] = None,
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(ge=1, le=500)] = 50,
) -> Page[AdminUser]:
    """All registered users."""
    return service.list_users(search=search, page=page, page_size=page_size)


@router.patch("/users/{user_id}")
def update_user(
    user_id: str,
    update: UserAdminUpdate,
    service: AdminServiceDep,
    acting_user: CurrentUser,
    _: RequireAdmin,
) -> AdminUser:
    """Update a user's role or active state."""
    return service.update_user(user_id, update, acting_user=acting_user)
