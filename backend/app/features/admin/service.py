"""Admin catalog management, user management and dashboard metrics."""

from __future__ import annotations

import logging
import re
from datetime import UTC, datetime, timedelta
from typing import TYPE_CHECKING

from sqlalchemy.exc import SQLAlchemyError

from app.core.config import resolve_avatar_url
from app.core.exceptions import (
    BadRequestError,
    ForbiddenError,
    NotFoundError,
    UpstreamError,
)
from app.core.messages import Messages
from app.core.pagination import Page, page_offset
from app.features.admin.repository import AdminRepository
from app.features.admin.schemas import (
    AdminDashboardResponse,
    AdminUser,
    DeletedResponse,
    ImportedSong,
    PlaylistImportResult,
)
from app.features.artists.catalog import (
    ArtistCatalogService,
    ArtistNotFoundError,
    serialize_artist,
)
from app.features.artists.repository import ArtistRepository
from app.features.auth.service import AuthService
from app.features.songs.repository import SongRepository
from app.features.songs.schemas import LibrarySong, Song
from app.features.songs.service import SongService
from app.features.users.models import UserModel, UserRole
from app.integrations.youtube.ytdlp import YouTubeError, YoutubeService, youtube_service

if TYPE_CHECKING:
    from sqlalchemy.orm import Session

    from app.features.admin.schemas import (
        ArtistUpdate,
        PlaylistImportRequest,
        SongImportRequest,
        SongUpdate,
        UserAdminUpdate,
    )
    from app.features.artists.models import ArtistModel
    from app.features.artists.schemas import ArtistOut
    from app.features.songs.models import SongModel

logger = logging.getLogger(__name__)

_VIDEO_ID_RE = re.compile(r"^[A-Za-z0-9_-]{11}$")
_VIDEO_ID_PATTERNS = (
    r"youtu\.be/([A-Za-z0-9_-]{11})",
    r"[?&]v=([A-Za-z0-9_-]{11})",
    r"/watch\?v=([A-Za-z0-9_-]{11})",
)


class SongNotFoundError(NotFoundError):
    default_detail = Messages.SONG_NOT_FOUND


class UserNotFoundError(NotFoundError):
    default_detail = Messages.USER_NOT_FOUND


def extract_video_id(value: str) -> str | None:
    """An 11-char YouTube video id from a bare id or a watch/short URL."""
    text = value.strip()
    if _VIDEO_ID_RE.fullmatch(text):
        return text
    for pattern in _VIDEO_ID_PATTERNS:
        match = re.search(pattern, text)
        if match:
            return match.group(1)
    return None


def serialize_user(user: UserModel) -> AdminUser:
    return AdminUser(
        id=user.id,
        email=user.email,
        username=user.username,
        display_name=user.display_name,
        avatar_url=resolve_avatar_url(user.avatar_url),
        role=user.role,
        is_active=user.is_active,
        is_super_admin=AuthService.is_super_admin(user),
        created_at=user.created_at.isoformat() if user.created_at else None,
    )


def _library_song(song: SongModel) -> LibrarySong:
    return LibrarySong.model_validate(SongService.serialize(song))


class AdminService:
    """Catalog management and dashboard metrics for admins."""

    def __init__(
        self,
        db: Session,
        *,
        repository: AdminRepository | None = None,
        artists: ArtistRepository | None = None,
        songs: SongService | None = None,
        youtube: YoutubeService = youtube_service,
    ) -> None:
        self.db = db
        self.admin = repository or AdminRepository(db)
        self.artists = artists or ArtistRepository(db)
        self.catalog = ArtistCatalogService(db, repository=self.artists)
        self.songs = songs or SongService(db)
        self.song_repo = SongRepository(db)
        self.youtube = youtube

    # -- dashboard -----------------------------------------------------------
    def dashboard(self) -> AdminDashboardResponse:
        since = datetime.now(UTC).replace(tzinfo=None) - timedelta(days=30)
        return AdminDashboardResponse(**self.admin.dashboard_counts(plays_since=since))

    # -- artists -------------------------------------------------------------
    def list_artists(
        self,
        *,
        search: str | None = None,
        sort_by: str = "created_at",
        order: str = "desc",
        page: int = 1,
        page_size: int = 50,
        source: str | None = None,
        published: bool | None = None,
    ) -> Page[ArtistOut]:
        total, items = self.artists.list_all(
            search=search,
            source=source,
            published=published,
            sort_by=sort_by,
            order=order,
            offset=page_offset(page, page_size),
            limit=page_size,
        )
        return Page(
            total=total,
            items=[serialize_artist(artist, current_user_id=None) for artist in items],
        )

    def _get_artist(self, artist_id: str) -> ArtistModel:
        artist = self.artists.get(artist_id)
        if artist is None:
            raise ArtistNotFoundError
        return artist

    def _save_artist(self, artist: ArtistModel) -> ArtistOut:
        self.db.commit()
        self.db.refresh(artist)
        return serialize_artist(artist, current_user_id=None)

    def update_artist(self, artist_id: str, update: ArtistUpdate) -> ArtistOut:
        artist = self._get_artist(artist_id)
        if update.name is not None:
            artist.name = update.name.strip()
        if update.bio is not None:
            artist.bio = update.bio
        if update.genres is not None:
            artist.genres = [genre for genre in update.genres if genre]
        if update.thumbnail_url is not None:
            artist.thumbnail_url = update.thumbnail_url
        return self._save_artist(artist)

    def set_artist_featured(self, artist_id: str, *, featured: bool) -> ArtistOut:
        artist = self._get_artist(artist_id)
        artist.is_featured = featured
        return self._save_artist(artist)

    def set_artist_published(self, artist_id: str, *, published: bool) -> ArtistOut:
        artist = self._get_artist(artist_id)
        artist.is_published = published
        return self._save_artist(artist)

    def delete_artist(self, artist_id: str) -> DeletedResponse:
        self.artists.delete(self._get_artist(artist_id))
        self.db.commit()
        return DeletedResponse(id=artist_id)

    # -- songs ---------------------------------------------------------------
    def list_songs(
        self,
        *,
        search: str | None = None,
        page: int = 1,
        page_size: int = 50,
        published: bool | None = None,
    ) -> Page[LibrarySong]:
        total, items = self.admin.list_songs(
            search=search,
            published=published,
            offset=page_offset(page, page_size),
            limit=page_size,
        )
        return Page(total=total, items=[_library_song(song) for song in items])

    def _get_song(self, song_id: str) -> SongModel:
        song = self.song_repo.get(song_id)
        if song is None:
            raise SongNotFoundError
        return song

    def _save_song(self, song: SongModel) -> LibrarySong:
        self.db.commit()
        self.db.refresh(song)
        return _library_song(song)

    def import_song(self, data: SongImportRequest) -> ImportedSong:
        video_id = extract_video_id(data.url)
        if not video_id:
            raise BadRequestError(Messages.INVALID_YOUTUBE_VIDEO)
        try:
            resolved = self.youtube.extract_playlist_info(
                f"https://www.youtube.com/watch?v={video_id}"
            )
        except YouTubeError:
            logger.warning(
                "Song import extraction failed for %s", video_id, exc_info=True
            )
            raise UpstreamError(Messages.COULD_NOT_RESOLVE_SONG) from None
        if not resolved:
            raise BadRequestError(Messages.COULD_NOT_RESOLVE_SONG)
        item = resolved[0]
        db_song = self.songs.upsert(
            Song(
                id=item["id"],
                title=item.get("title") or "Unknown Title",
                uploader=item.get("uploader") or "Unknown Artist",
                thumbnail=item.get("thumbnail") or "",
                duration=item.get("duration") or 0,
            )
        )
        self.catalog.sync_song_artists(db_song)
        self.db.refresh(db_song)
        return ImportedSong(**dict(_library_song(db_song)), imported=True)

    def update_song(self, song_id: str, update: SongUpdate) -> LibrarySong:
        song = self._get_song(song_id)
        if update.title is not None:
            song.title = update.title
        if update.uploader is not None:
            song.uploader = update.uploader
        if update.thumbnail is not None:
            song.thumbnail = update.thumbnail
        return self._save_song(song)

    def set_song_featured(self, song_id: str, *, featured: bool) -> LibrarySong:
        song = self._get_song(song_id)
        song.is_featured = featured
        return self._save_song(song)

    def set_song_published(self, song_id: str, *, published: bool) -> LibrarySong:
        song = self._get_song(song_id)
        song.is_published = published
        return self._save_song(song)

    def delete_song(self, song_id: str) -> DeletedResponse:
        self.admin.delete(self._get_song(song_id))
        self.db.commit()
        return DeletedResponse(id=song_id)

    # -- playlist -> catalog import -------------------------------------------
    def import_playlist(self, data: PlaylistImportRequest) -> PlaylistImportResult:
        try:
            songs_data = self.youtube.extract_playlist_info(data.url)
        except YouTubeError:
            logger.warning("Playlist import extraction failed", exc_info=True)
            raise UpstreamError(Messages.PLAYLIST_IMPORT_FAILED) from None
        if not songs_data:
            raise BadRequestError(Messages.PLAYLIST_IMPORT_FAILED)

        imported = skipped = failed = 0
        for item in songs_data:
            song_id = item.get("id")
            if not song_id:
                failed += 1
                continue
            if self.admin.song_exists(song_id):
                skipped += 1
                continue
            try:
                db_song = self.songs.upsert(
                    Song(
                        id=song_id,
                        title=item.get("title") or "Unknown Title",
                        uploader=item.get("uploader") or "Unknown Artist",
                        thumbnail=item.get("thumbnail") or "",
                        duration=item.get("duration") or 0,
                    )
                )
                self.catalog.sync_song_artists(db_song)
                imported += 1
            except SQLAlchemyError:
                self.db.rollback()
                logger.warning(
                    "Playlist import song failed for %s", song_id, exc_info=True
                )
                failed += 1
        return PlaylistImportResult(
            total=len(songs_data),
            imported=imported,
            skipped_existing=skipped,
            failed=failed,
        )

    # -- users ---------------------------------------------------------------
    def list_users(
        self, *, search: str | None = None, page: int = 1, page_size: int = 50
    ) -> Page[AdminUser]:
        total, users = self.admin.list_users(
            search=search, offset=page_offset(page, page_size), limit=page_size
        )
        return Page(total=total, items=[serialize_user(user) for user in users])

    def update_user(
        self, user_id: str, update: UserAdminUpdate, *, acting_user: UserModel
    ) -> AdminUser:
        user = self.admin.get_user(user_id)
        if user is None:
            raise UserNotFoundError

        if update.role is not None:
            if update.role not in (UserRole.ADMIN.value, UserRole.USER.value):
                raise BadRequestError(Messages.INVALID_ROLE)
            if user.id == acting_user.id and update.role != UserRole.ADMIN.value:
                raise BadRequestError(Messages.CANNOT_DEMOTE_SELF)
        if (
            update.is_active is not None
            and user.id == acting_user.id
            and not update.is_active
        ):
            raise BadRequestError(Messages.CANNOT_DEACTIVATE_SELF)

        # Only the super admin (ROOT_ADMIN_EMAIL) may change another admin's
        # account. Regular admins can still promote users to admin and manage
        # regular accounts, but admin accounts are off-limits to them.
        if user.role == UserRole.ADMIN.value and not AuthService.is_super_admin(
            acting_user
        ):
            raise ForbiddenError(Messages.ADMIN_ACCOUNT_CHANGE_RESTRICTED)

        if update.role is not None:
            user.role = update.role
        if update.is_active is not None:
            user.is_active = update.is_active
        self.db.commit()
        self.db.refresh(user)
        return serialize_user(user)
