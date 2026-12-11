from datetime import UTC, datetime, timedelta

import pytest
from sqlalchemy.orm import Session

from app.core.exceptions import DomainError
from app.features.artists.catalog import ArtistCatalogService, serialize_artist
from app.features.artists.discography import ArtistDiscographyService
from app.features.artists.enrichment import ArtistEnricher
from app.features.artists.follow import ArtistFollowService
from app.features.artists.identity import ArtistIdentityService
from app.features.artists.suggestions import ArtistSuggestionService
from app.features.history.schemas import HistoryRecordCreate
from app.features.history.service import HistoryService
from app.features.songs.models import SongModel
from app.features.songs.schemas import Song
from app.features.songs.service import SongService
from app.features.stats.schemas import NamedPlays
from app.features.stats.service import StatsService
from app.features.users.models import UserModel
from app.integrations.ytmusic.client import ytmusic_service

# The autouse conftest fixture stubs
# ArtistSuggestionService._discover_related_artists so featured/suggested
# endpoints stay offline. Capture the real implementation at import time
# (before fixtures run) for the focused test below.
_REAL_DISCOVER_RELATED_ARTISTS = ArtistSuggestionService._discover_related_artists


def make_song(db: Session, song_id: str, uploader: str) -> SongModel:
    song = Song(id=song_id, title=f"Title {song_id}", uploader=uploader, thumbnail="")
    return SongService.upsert_song(db, song)


class TestGetOrCreateArtist:
    def test_creates_and_reuses(self, db: Session) -> None:
        artist = ArtistCatalogService(db).get_or_create_artist("  Radiohead  ")
        assert artist.name == "Radiohead"
        assert artist.slug == "radiohead"

        again = ArtistCatalogService(db).get_or_create_artist("radiohead")
        assert again.id == artist.id

    def test_slug_collision_gets_suffix(self, db: Session) -> None:
        first = ArtistCatalogService(db).get_or_create_artist("AC/DC")
        second = ArtistCatalogService(db).get_or_create_artist("Ac Dc")
        assert first.id != second.id
        assert second.slug.startswith("ac-dc-")

    def test_empty_name_rejected(self, db: Session) -> None:
        with pytest.raises(DomainError) as exc_info:
            ArtistCatalogService(db).get_or_create_artist("   ")
        assert exc_info.value.status_code == 400


class TestSyncSongArtists:
    def test_links_split_artists(self, db: Session) -> None:
        db_song = make_song(db, "song1", "Artist One feat. Artist Two")
        ArtistCatalogService(db).sync_song_artists(db_song)

        names = sorted(a.name for a in db_song.artists)
        assert names == ["Artist One", "Artist Two"]

    def test_idempotent(self, db: Session) -> None:
        db_song = make_song(db, "song2", "Solo Artist")
        ArtistCatalogService(db).sync_song_artists(db_song)
        ArtistCatalogService(db).sync_song_artists(db_song)
        assert len(db_song.artists) == 1


class TestArtistSerialization:
    def test_serialize(self, db: Session, test_user: UserModel) -> None:
        artist = ArtistCatalogService(db).get_or_create_artist("Radiohead")
        result = serialize_artist(artist, current_user_id=test_user.id).model_dump()
        assert result["name"] == "Radiohead"
        assert result["slug"] == "radiohead"
        assert result["is_following"] is False
        assert result["follower_count"] == 0
        assert result["more_info"] is None

    def test_serialize_more_info(self, db: Session, test_user: UserModel) -> None:
        artist = ArtistCatalogService(db).get_or_create_artist("Radiohead")
        artist.bio = "British rock band"
        artist.channel_metadata = {
            "subscribers": 4_000_000,
            "view_count": 1_000_000_000,
            "video_count": 60,
            "country": "GB",
            "is_verified": True,
            "handle": "@radiohead",
            "channel_url": "https://www.youtube.com/@radiohead",
            "description": "British rock band",
            "links": ["https://radiohead.com"],
        }
        db.commit()

        result = serialize_artist(artist, current_user_id=test_user.id).model_dump()

        assert result["more_info"]["subscribers"] == 4_000_000
        assert result["more_info"]["video_count"] == 60
        assert result["more_info"]["handle"] == "@radiohead"
        assert result["more_info"]["links"] == ["https://radiohead.com"]


class TestToggleFollow:
    def test_follow_and_unfollow(self, db: Session, test_user: UserModel) -> None:
        artist = ArtistCatalogService(db).get_or_create_artist("Radiohead")

        result = ArtistFollowService(db).toggle_follow(
            artist_id=artist.id, user=test_user
        )
        assert result.model_dump() == {"is_following": True, "follower_count": 1}

        result = ArtistFollowService(db).toggle_follow(
            artist_id=artist.id, user=test_user
        )
        assert result.model_dump() == {"is_following": False, "follower_count": 0}

    def test_following_list(self, db: Session, test_user: UserModel) -> None:
        followed = ArtistCatalogService(db).get_or_create_artist("Radiohead")
        not_followed = ArtistCatalogService(db).get_or_create_artist("Coldplay")
        ArtistFollowService(db).toggle_follow(artist_id=followed.id, user=test_user)

        result = ArtistCatalogService(db).get_following_artists(test_user)
        assert [a.slug for a in result] == ["radiohead"]
        assert all(a.is_following for a in result)
        assert not_followed.name


class TestArtistQueries:
    def test_get_all_artists(self, db: Session, test_user: UserModel) -> None:
        radiohead = ArtistCatalogService(db).get_or_create_artist("Radiohead")
        coldplay = ArtistCatalogService(db).get_or_create_artist("Coldplay")
        ArtistFollowService(db).toggle_follow(artist_id=radiohead.id, user=test_user)
        ArtistFollowService(db).toggle_follow(artist_id=coldplay.id, user=test_user)

        result = ArtistCatalogService(db).get_all_artists(
            test_user, sort_by="name", order="asc"
        )
        assert result.total == 2
        assert [a.name for a in result.items] == ["Coldplay", "Radiohead"]

        search = ArtistCatalogService(db).get_all_artists(test_user, search="radio")
        assert search.total == 1

    def test_get_all_artists_search_escapes_like_wildcards(
        self, db: Session, test_user: UserModel
    ) -> None:
        radiohead = ArtistCatalogService(db).get_or_create_artist("Radiohead")
        percent = ArtistCatalogService(db).get_or_create_artist("100% Pure")
        for artist in (radiohead, percent):
            ArtistFollowService(db).toggle_follow(artist_id=artist.id, user=test_user)
        catalog = ArtistCatalogService(db)

        assert [
            a.name for a in catalog.get_all_artists(test_user, search="%").items
        ] == ["100% Pure"]
        assert catalog.get_all_artists(test_user, search="_").total == 0
        assert [
            a.name for a in catalog.get_following_artists(test_user, search="%")
        ] == ["100% Pure"]

    def test_get_all_artists_sorted_by_created_at(
        self, db: Session, test_user: UserModel
    ) -> None:
        radiohead = ArtistCatalogService(db).get_or_create_artist("Radiohead")
        coldplay = ArtistCatalogService(db).get_or_create_artist("Coldplay")

        radiohead.created_at = datetime.now(UTC) - timedelta(days=2)
        coldplay.created_at = datetime.now(UTC) - timedelta(days=1)
        db.commit()
        ArtistFollowService(db).toggle_follow(artist_id=radiohead.id, user=test_user)
        ArtistFollowService(db).toggle_follow(artist_id=coldplay.id, user=test_user)

        result = ArtistCatalogService(db).get_all_artists(
            test_user, sort_by="created_at", order="desc"
        )
        assert result.total == 2
        assert [a.name for a in result.items] == ["Coldplay", "Radiohead"]

    def test_get_all_artists_sorted_by_plays(
        self, db: Session, test_user: UserModel
    ) -> None:
        ArtistCatalogService(db).get_or_create_artist("Radiohead").genres = ["rock"]
        ArtistCatalogService(db).get_or_create_artist("Coldplay").genres = ["rock"]
        db.commit()

        def play(song_id: str, uploader: str, times: int) -> None:
            for _ in range(times):
                HistoryService(db).record_listen(
                    user_id=test_user.id,
                    data=HistoryRecordCreate(
                        song=Song(
                            id=song_id,
                            title=song_id,
                            uploader=uploader,
                            thumbnail="",
                        ),
                    ),
                )

        play("vid1", "Radiohead", 4)
        play("vid2", "Coldplay", 3)

        result = ArtistCatalogService(db).get_all_artists(
            test_user, sort_by="plays", order="desc"
        )
        assert result.total == 2
        assert [a.name for a in result.items] == ["Radiohead", "Coldplay"]
        assert result.items[0].play_count == 4

        asc = ArtistCatalogService(db).get_all_artists(
            test_user, sort_by="plays", order="asc"
        )
        assert [a.name for a in asc.items] == ["Coldplay", "Radiohead"]

    def test_get_artist_by_slug_with_songs(
        self, db: Session, test_user: UserModel
    ) -> None:
        ArtistCatalogService(db).get_or_create_artist("Radiohead")
        db_song = make_song(db, "song1", "Radiohead")
        ArtistCatalogService(db).sync_song_artists(db_song)

        result = ArtistCatalogService(db).get_artist_by_slug("radiohead", test_user)
        assert result.name == "Radiohead"
        assert [s.id for s in result.songs] == ["song1"]

    def test_get_artist_not_found(self, db: Session) -> None:
        with pytest.raises(DomainError) as exc_info:
            ArtistCatalogService(db).get_artist_by_slug("nope", None)
        assert exc_info.value.status_code == 404

    def test_get_artist_by_slug_skips_sync_enrichment(
        self, db: Session, monkeypatch
    ) -> None:
        ArtistCatalogService(db).get_or_create_artist("Radiohead")

        def boom(*args, **kwargs):
            raise RuntimeError

        monkeypatch.setattr(ArtistEnricher, "enrich", boom)

        # MusicBrainz enrichment never runs in the request path any more: the
        # router schedules it as a background task instead.
        result = ArtistCatalogService(db).get_artist_by_slug("radiohead", None)
        assert result.name == "Radiohead"
        assert result.is_enriched is False

        with pytest.raises(RuntimeError):
            ArtistIdentityService(db).enrich_artist(result.id)

    def test_enrich_artist_applies_musicbrainz_identity(
        self, db: Session, monkeypatch
    ) -> None:
        artist = ArtistCatalogService(db).get_or_create_artist("Radiohead")
        monkeypatch.setattr(
            ArtistEnricher,
            "enrich",
            staticmethod(
                lambda name: {
                    "external_ids": {"musicbrainz_id": "mbid-1"},
                    "identity": {
                        "entity_type": "group",
                        "status": "verified",
                        "confidence": 1.0,
                        "source": "musicbrainz",
                    },
                    "genres": ["rock"],
                }
            ),
        )

        result = ArtistIdentityService(db).enrich_artist(artist.id)

        assert result.is_enriched is True
        assert result.entity_type == "group"
        assert result.genres == ["rock"]
        assert serialize_artist(artist, current_user_id=None).identity_status == (
            "verified"
        )

    def test_albums_grouped(self, db: Session) -> None:
        ArtistCatalogService(db).get_or_create_artist("Radiohead")
        db_song = make_song(db, "song1", "Radiohead")
        ArtistCatalogService(db).sync_song_artists(db_song)

        result = ArtistDiscographyService(db).get_artist_albums("radiohead")
        assert result.albums[0].name == "Singles"
        assert len(result.albums[0].songs) == 1


def test_discover_related_artists_reports_subscribers_not_followers(
    db: Session, monkeypatch
) -> None:
    class FakeYTMusic:
        def search(self, artist_name, filter=None, limit=1):  # noqa: A002
            return [{"browseId": f"CH-{artist_name}"}]

        def get_artist(self, browse_id):
            return {
                "related": {
                    "results": [
                        {
                            "title": "Related Artist",
                            "browseId": "CH-RELATED",
                            "subscribers": "1.42M",
                            "thumbnails": [
                                {"url": "http://small"},
                                {"url": "http://big"},
                            ],
                        }
                    ]
                }
            }

    monkeypatch.setattr(ytmusic_service, "_client_instance", FakeYTMusic())
    monkeypatch.setattr(
        StatsService,
        "get_top_artists",
        lambda self, *, user_id, limit: [NamedPlays(name="Played Artist", plays=5)],
    )
    monkeypatch.setattr(
        ArtistSuggestionService,
        "_discover_related_artists",
        _REAL_DISCOVER_RELATED_ARTISTS,
    )

    items = ArtistSuggestionService(db)._discover_related_artists("user-1")

    assert len(items) == 1
    item = items[0].model_dump()
    assert item["name"] == "Related Artist"
    assert item["is_external"] is True
    assert item["subscribers"] == 1_420_000
    assert item["follower_count"] == 0
    assert item["reason"] == "Because you listen to Played Artist"
