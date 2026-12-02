from sqlalchemy.orm import Session

from app.features.artists.catalog import ArtistCatalogService
from app.features.artists.models import ArtistModel
from app.features.history.schemas import HistoryRecordCreate
from app.features.history.service import HistoryService
from app.features.songs.schemas import Song
from app.features.songs.service import SongService
from app.features.stats.service import StatsService
from app.features.users.models import UserModel


def make_artist(db: Session, name: str, genres: list[str]) -> ArtistModel:
    artist = ArtistCatalogService(db).get_or_create_artist(name)
    artist.genres = genres
    db.commit()
    return artist


def record(
    db: Session, user_id: str, song_id: str, uploader: str, duration: int = 60
) -> None:
    HistoryService.record_listen(
        db,
        user_id=user_id,
        data=HistoryRecordCreate(
            song=Song(id=song_id, title=song_id, uploader=uploader, thumbnail=""),
            play_duration=duration,
        ),
    )


class TestStatsService:
    def test_aggregates(self, db: Session, test_user: UserModel) -> None:
        make_artist(db, "Radiohead", ["rock", "alternative"])
        db_song = SongService.upsert_song(
            db, Song(id="vid1", title="Creep", uploader="Radiohead", thumbnail="")
        )
        ArtistCatalogService(db).sync_song_artists(db_song)

        record(db, test_user.id, "vid1", "Radiohead", 60)
        record(db, test_user.id, "vid1", "Radiohead", 30)

        stats = StatsService(db).get_stats(user_id=test_user.id).model_dump()
        assert stats["total_plays"] == 2
        assert stats["total_play_time"] == 90
        assert stats["top_songs"][0]["song"]["id"] == "vid1"
        assert stats["top_songs"][0]["count"] == 2
        assert stats["top_artists"] == [{"name": "Radiohead", "plays": 2}]
        assert {g["name"] for g in stats["genres"]} == {"rock", "alternative"}
        assert stats["cached"] is False

    def test_cached_on_second_call(self, db: Session, test_user: UserModel) -> None:
        record(db, test_user.id, "vid1", "Radiohead", 60)

        first = StatsService(db).get_stats(user_id=test_user.id).model_dump()
        second = StatsService(db).get_stats(user_id=test_user.id).model_dump()
        assert first["cached"] is False
        assert second["cached"] is True
        assert second["total_plays"] == 1

    def test_recalculate_forces_refresh(
        self, db: Session, test_user: UserModel
    ) -> None:
        record(db, test_user.id, "vid1", "Radiohead", 60)
        StatsService(db).get_stats(user_id=test_user.id).model_dump()
        record(db, test_user.id, "vid2", "Coldplay", 30)

        cached = StatsService(db).get_stats(user_id=test_user.id).model_dump()
        assert cached["total_plays"] == 1

        fresh = StatsService(db).recalculate(user_id=test_user.id).model_dump()
        assert fresh["total_plays"] == 2
        assert fresh["cached"] is False

    def test_top_helpers(self, db: Session, test_user: UserModel) -> None:
        record(db, test_user.id, "vid1", "Radiohead", 60)
        record(db, test_user.id, "vid2", "Coldplay", 30)

        assert [
            a.name for a in StatsService(db).get_top_artists(user_id=test_user.id)
        ] == [
            "Radiohead",
            "Coldplay",
        ]
        assert StatsService(db).get_top_songs(user_id=test_user.id)[0].song.id == "vid1"
        assert StatsService(db).get_genres(user_id=test_user.id) == []

    def test_genres_resolved_from_uploader(
        self,
        db: Session,
        test_user: UserModel,
        monkeypatch,
    ) -> None:
        record(db, test_user.id, "vid1", "Coldplay", 60)
        record(db, test_user.id, "vid1", "Coldplay", 30)

        monkeypatch.setattr(
            "app.features.stats.genres.GenreService.cached_artist_genres",
            lambda self, name: ["rock", "pop"] if name.lower() == "coldplay" else [],
        )

        stats = StatsService(db).get_stats(user_id=test_user.id).model_dump()
        assert stats["top_artists"] == [{"name": "Coldplay", "plays": 2}]
        assert {g["name"] for g in stats["genres"]} == {"rock", "pop"}
        assert {g["plays"] for g in stats["genres"]} == {2}

    def test_genres_scaled_by_plays(self, db: Session, test_user: UserModel) -> None:
        make_artist(db, "Radiohead", ["rock"])
        db_song = SongService.upsert_song(
            db, Song(id="vid1", title="Creep", uploader="Radiohead", thumbnail="")
        )
        ArtistCatalogService(db).sync_song_artists(db_song)
        record(db, test_user.id, "vid1", "Radiohead", 60)
        record(db, test_user.id, "vid1", "Radiohead", 60)

        stats = StatsService(db).get_stats(user_id=test_user.id).model_dump()
        assert stats["genres"] == [{"name": "rock", "plays": 2}]
