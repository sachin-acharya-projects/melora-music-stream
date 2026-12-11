"""Playlist endpoints: library, detail, songs, collaboration, sharing, import."""

from typing import Annotated

from fastapi import APIRouter, Depends, Query

from app.api.deps import CurrentUser, OptionalUser, SessionDep
from app.features.playlist_sharing.service import PlaylistShareService
from app.features.playlists.collaborators import PlaylistCollaboratorService
from app.features.playlists.importer import PlaylistImportService
from app.features.playlists.schemas import (
    CollaborativeState,
    CollaboratorChanged,
    CollaboratorCreate,
    CollaboratorOut,
    CollectionSort,
    FollowState,
    MessageResponse,
    PlaylistCollectionSortUpdate,
    PlaylistCreate,
    PlaylistCreated,
    PlaylistDetail,
    PlaylistImport,
    PlaylistImported,
    PlaylistOption,
    PlaylistPreferences,
    PlaylistPreferencesUpdate,
    PlaylistReorder,
    PlaylistReordered,
    PlaylistSummary,
    PlaylistUpdate,
    PlaylistUpdated,
    SharedPlaylist,
    ShareToken,
    SongAdded,
    SongsAdded,
)
from app.features.playlists.service import PlaylistService
from app.features.playlists.songs import PlaylistSongService
from app.features.songs.schemas import Song

router = APIRouter()


def get_playlist_service(db: SessionDep) -> PlaylistService:
    return PlaylistService(db)


def get_playlist_song_service(db: SessionDep) -> PlaylistSongService:
    return PlaylistSongService(db)


def get_collaborator_service(db: SessionDep) -> PlaylistCollaboratorService:
    return PlaylistCollaboratorService(db)


def get_share_service(db: SessionDep) -> PlaylistShareService:
    return PlaylistShareService(db)


def get_import_service(db: SessionDep) -> PlaylistImportService:
    return PlaylistImportService(db)


PlaylistServiceDep = Annotated[PlaylistService, Depends(get_playlist_service)]
PlaylistSongServiceDep = Annotated[
    PlaylistSongService, Depends(get_playlist_song_service)
]
CollaboratorServiceDep = Annotated[
    PlaylistCollaboratorService, Depends(get_collaborator_service)
]
ShareServiceDep = Annotated[PlaylistShareService, Depends(get_share_service)]
ImportServiceDep = Annotated[PlaylistImportService, Depends(get_import_service)]


@router.get("/")
def get_playlists(
    service: PlaylistServiceDep,
    user: CurrentUser,
    sort_by: Annotated[str, Query(pattern="^(name|created_at)$")] = "created_at",
    order: Annotated[str, Query(pattern="^(asc|desc)$")] = "desc",
    q: Annotated[str | None, Query(max_length=100)] = None,
    membership: Annotated[str, Query(pattern="^(all|owned|collaborating)$")] = "all",
) -> list[PlaylistSummary]:
    return service.get_all_playlists(
        user, sort_by=sort_by, order=order, search=q, membership=membership
    )


@router.get("/collection-sort")
def get_collection_sort(
    service: PlaylistServiceDep, user: CurrentUser
) -> CollectionSort:
    return service.get_collection_sort(user)


@router.patch("/collection-sort")
def update_collection_sort(
    data: PlaylistCollectionSortUpdate, service: PlaylistServiceDep, user: CurrentUser
) -> CollectionSort:
    return service.update_collection_sort(user, data)


@router.get("/discover")
def get_discover_playlists(
    service: PlaylistServiceDep,
    user: CurrentUser,
    limit: Annotated[int, Query(ge=1, le=100)] = 50,
    q: Annotated[str | None, Query(max_length=100)] = None,
) -> list[PlaylistSummary]:
    return service.get_discover_playlists(user, limit=limit, search=q)


@router.get("/following")
def get_following_playlists(
    service: PlaylistServiceDep,
    user: CurrentUser,
    q: Annotated[str | None, Query(max_length=100)] = None,
) -> list[PlaylistSummary]:
    return service.get_following_playlists(user, search=q)


@router.get("/options")
def get_playlist_options(
    service: PlaylistServiceDep, user: CurrentUser
) -> list[PlaylistOption]:
    """Lightweight id + name pairs for pickers (no song payload)."""
    return service.get_playlist_options(user)


@router.get("/shared/{token}")
def get_shared_playlist(token: str, service: ShareServiceDep) -> SharedPlaylist:
    return service.get_shared_playlist(token)


@router.post("/{playlist_id}/share")
def create_share_link(
    playlist_id: str, service: ShareServiceDep, user: CurrentUser
) -> ShareToken:
    return ShareToken(
        token=service.create_share_link(playlist_id=playlist_id, user=user)
    )


@router.delete("/{playlist_id}/share")
def revoke_share_link(
    playlist_id: str, service: ShareServiceDep, user: CurrentUser
) -> MessageResponse:
    return service.revoke_share_link(playlist_id=playlist_id, user=user)


@router.get("/{playlist_id}/preferences")
def get_playlist_preferences(
    playlist_id: str, service: PlaylistServiceDep, user: CurrentUser
) -> PlaylistPreferences:
    return service.get_playlist_preferences(playlist_id=playlist_id, user=user)


@router.patch("/{playlist_id}/preferences")
def update_playlist_preferences(
    playlist_id: str,
    data: PlaylistPreferencesUpdate,
    service: PlaylistServiceDep,
    user: CurrentUser,
) -> PlaylistPreferences:
    return service.update_playlist_preferences(
        playlist_id=playlist_id, user=user, data=data
    )


@router.get("/{playlist_id}")
def get_playlist(
    playlist_id: str,
    service: PlaylistServiceDep,
    user: OptionalUser,
    q: Annotated[str | None, Query()] = None,
    sort_by: Annotated[
        str, Query(pattern="^(title|uploader|duration|created_at|position)$")
    ] = "created_at",
    order: Annotated[str, Query(pattern="^(asc|desc)$")] = "desc",
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(ge=1, le=500)] = 50,
) -> PlaylistDetail:
    return service.get_playlist_by_id(
        playlist_id,
        user,
        search_query=q,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/{playlist_id}/follow")
def toggle_follow(
    playlist_id: str, service: PlaylistServiceDep, user: CurrentUser
) -> FollowState:
    return service.toggle_follow(playlist_id=playlist_id, user=user)


@router.post("/{playlist_id}/collaborative")
def toggle_collaborative(
    playlist_id: str, service: CollaboratorServiceDep, user: CurrentUser
) -> CollaborativeState:
    return service.toggle_collaborative(playlist_id=playlist_id, user=user)


@router.get("/{playlist_id}/collaborators")
def get_collaborators(
    playlist_id: str, service: CollaboratorServiceDep, user: CurrentUser
) -> list[CollaboratorOut]:
    return service.get_collaborators(playlist_id=playlist_id, user=user)


@router.post("/{playlist_id}/collaborators")
def add_collaborator(
    playlist_id: str,
    data: CollaboratorCreate,
    service: CollaboratorServiceDep,
    user: CurrentUser,
) -> CollaboratorChanged:
    return service.add_collaborator(
        playlist_id=playlist_id, user_id=data.user_id, role=data.role, user=user
    )


@router.delete("/{playlist_id}/collaborators/{user_id}")
def remove_collaborator(
    playlist_id: str, user_id: str, service: CollaboratorServiceDep, user: CurrentUser
) -> MessageResponse:
    return service.remove_collaborator(
        playlist_id=playlist_id, user_id=user_id, user=user
    )


@router.post("/")
def create_playlist(
    data: PlaylistCreate, service: PlaylistServiceDep, user: CurrentUser
) -> PlaylistCreated:
    return service.create_playlist(
        user=user,
        name=data.name,
        description=data.description,
        visibility=data.visibility,
    )


@router.patch("/{playlist_id}")
def update_playlist(
    playlist_id: str,
    data: PlaylistUpdate,
    service: PlaylistServiceDep,
    user: CurrentUser,
) -> PlaylistUpdated:
    return service.update_playlist(playlist_id=playlist_id, user=user, data=data)


@router.delete("/{playlist_id}")
def delete_playlist(
    playlist_id: str, service: PlaylistServiceDep, user: CurrentUser
) -> MessageResponse:
    return service.delete_playlist(playlist_id=playlist_id, user=user)


@router.post("/{playlist_id_or_name}/add")
def add_to_playlist(
    playlist_id_or_name: str,
    song: Song,
    service: PlaylistSongServiceDep,
    user: CurrentUser,
) -> SongAdded:
    return service.add_song_to_playlist(
        playlist_id_or_name=playlist_id_or_name, song=song, user=user
    )


@router.post("/{playlist_id_or_name}/add-bulk")
def add_songs_to_playlist(
    playlist_id_or_name: str,
    songs: list[Song],
    service: PlaylistSongServiceDep,
    user: CurrentUser,
) -> SongsAdded:
    return service.add_songs_bulk_to_playlist(
        playlist_id_or_name=playlist_id_or_name, songs=songs, user=user
    )


@router.delete("/{playlist_id}/songs/{song_id}")
def remove_song_from_playlist(
    playlist_id: str, song_id: str, service: PlaylistSongServiceDep, user: CurrentUser
) -> MessageResponse:
    return service.remove_song_from_playlist(
        playlist_id=playlist_id, song_id=song_id, user=user
    )


@router.post("/import")
def import_playlist(
    data: PlaylistImport, service: ImportServiceDep, user: CurrentUser
) -> PlaylistImported:
    return service.import_playlist(data, user)


@router.post("/{playlist_id}/sync")
def sync_playlist(
    playlist_id: str, service: ImportServiceDep, user: CurrentUser
) -> PlaylistImported:
    return service.sync_playlist(playlist_id=playlist_id, user=user)


@router.post("/{playlist_id}/reorder")
def reorder_playlist_songs(
    playlist_id: str,
    data: PlaylistReorder,
    service: PlaylistSongServiceDep,
    user: CurrentUser,
) -> PlaylistReordered:
    return service.reorder_songs(
        playlist_id=playlist_id, song_ids=data.song_ids, user=user
    )
