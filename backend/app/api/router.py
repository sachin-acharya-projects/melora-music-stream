"""Top-level API router: mounts every feature router under ``/api/v1``."""

from fastapi import APIRouter

from app.core.config import settings
from app.features.admin.router import router as admin_router
from app.features.albums.router import router as albums_router
from app.features.artists.router import router as artists_router
from app.features.auth.router import router as auth_router
from app.features.bug_reports.router import admin_router as bug_reports_admin_router
from app.features.bug_reports.router import router as bug_reports_router
from app.features.cache.router import router as cache_router
from app.features.discover.router import router as discover_router
from app.features.history.router import router as history_router
from app.features.media.router import router as media_router
from app.features.notifications.router import router as notifications_router
from app.features.playback_state.router import router as state_router
from app.features.playlists.router import router as playlists_router
from app.features.radio.router import router as radio_router
from app.features.recommendations.router import router as recommendations_router
from app.features.releases.router import router as releases_router
from app.features.search.router import router as search_router
from app.features.songs.router import router as songs_router
from app.features.stats.router import router as stats_router
from app.features.users.router import router as users_router

api_router = APIRouter()
api_router.include_router(admin_router, prefix="/admin", tags=["Admin"])
api_router.include_router(albums_router, prefix="/albums", tags=["Albums"])
api_router.include_router(artists_router, prefix="/artists", tags=["Artists"])
api_router.include_router(auth_router, prefix="/auth", tags=["Authentication"])
api_router.include_router(cache_router, prefix="/cache", tags=["Cache"])
api_router.include_router(discover_router, prefix="/discover", tags=["Discover"])
api_router.include_router(history_router, prefix="/history", tags=["History"])
api_router.include_router(
    notifications_router, prefix="/notifications", tags=["Notifications"]
)
api_router.include_router(radio_router, prefix="/radio", tags=["Radio"])
api_router.include_router(
    recommendations_router, prefix="/recommendations", tags=["Recommendations"]
)
api_router.include_router(releases_router, prefix="/releases", tags=["Releases"])
api_router.include_router(search_router, prefix="/search", tags=["Search"])
api_router.include_router(stats_router, prefix="/stats", tags=["Stats"])
api_router.include_router(media_router, tags=["Media"])
api_router.include_router(playlists_router, prefix="/playlists", tags=["Playlists"])
api_router.include_router(songs_router, prefix="/songs", tags=["Songs"])
api_router.include_router(state_router, prefix="/state", tags=["State"])
api_router.include_router(users_router, prefix="/users", tags=["Users"])
if settings.ENABLE_BUGREPORTER:
    api_router.include_router(bug_reports_router, prefix="/bugs", tags=["Bug Reports"])
    api_router.include_router(
        bug_reports_admin_router, prefix="/admin/bugs", tags=["Bug Reports"]
    )
