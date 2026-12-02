from app.db.associations import (
    album_favorites,
    playlist_follows,
    playlist_song,
    release_artist,
    song_artist,
    user_artist_follows,
    user_follows,
)
from app.features.admin.models import AdminSettingsModel
from app.features.albums.models import AlbumModel
from app.features.artists.models import ArtistIdentityModel, ArtistModel
from app.features.bug_reports.models import (
    BugReportModel,
    BugReportSeverity,
    BugReportStatus,
)
from app.features.history.models import ListeningHistoryModel
from app.features.notifications.models import NotificationModel
from app.features.playback_state.models import PlaybackStateModel
from app.features.playlist_sharing.models import PlaylistShareModel
from app.features.playlists.models import PlaylistModel, PlaylistPreferencesModel
from app.features.recordings.models import (
    RecordingEnrichmentJobModel,
    RecordingIdentityModel,
    RecordingModel,
)
from app.features.releases.models import (
    ReleaseEnrichmentJobModel,
    ReleaseIdentityModel,
    ReleaseModel,
    ReleaseTrackModel,
)
from app.features.search.models import SearchHistoryModel
from app.features.songs.models import SongModel
from app.features.stats.models import UserStatsModel
from app.features.users.models import UserModel, UserRole

__all__ = [
    "AdminSettingsModel",
    "AlbumModel",
    "ArtistIdentityModel",
    "ArtistModel",
    "BugReportModel",
    "BugReportSeverity",
    "BugReportStatus",
    "ListeningHistoryModel",
    "NotificationModel",
    "PlaybackStateModel",
    "PlaylistModel",
    "PlaylistPreferencesModel",
    "PlaylistShareModel",
    "RecordingEnrichmentJobModel",
    "RecordingIdentityModel",
    "RecordingModel",
    "ReleaseEnrichmentJobModel",
    "ReleaseIdentityModel",
    "ReleaseModel",
    "ReleaseTrackModel",
    "SearchHistoryModel",
    "SongModel",
    "UserModel",
    "UserRole",
    "UserStatsModel",
    "album_favorites",
    "playlist_follows",
    "playlist_song",
    "release_artist",
    "song_artist",
    "user_artist_follows",
    "user_follows",
]
