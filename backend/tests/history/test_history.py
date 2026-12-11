from datetime import UTC, datetime, timedelta
from typing import Any

from sqlalchemy.orm import Session

from app.features.history.models import ListeningHistoryModel
from app.features.history.schemas import HistoryRecordCreate
from app.features.history.service import HistoryService
from app.features.songs.models import SongModel
from app.features.songs.schemas import Song
from app.features.users.models import UserModel


def make_song(id_: str, uploader: str) -> Song:
    return Song(id=id_, title=f"Title {id_}", uploader=uploader, thumbnail="")


def record(db: Session, user_id: str, song: Song, **kwargs) -> dict[str, Any]:
    return (
        HistoryService(db)
        .record_listen(user_id=user_id, data=HistoryRecordCreate(song=song, **kwargs))
        .model_dump()
    )


class TestRecordListen:
    def test_creates_entry(self, db: Session, test_user: UserModel) -> None:
        result = record(db, test_user.id, make_song("vid1", "Radiohead"))
        assert result["song"]["id"] == "vid1"
        assert result["play_duration"] is None

        entry = (
            db.query(ListeningHistoryModel)
            .filter(ListeningHistoryModel.user_id == test_user.id)
            .first()
        )
        assert entry is not None
        assert entry.song_id == "vid1"

    def test_reuses_existing_song(self, db: Session, test_user: UserModel) -> None:
        record(db, test_user.id, make_song("vid1", "Radiohead"))
        record(db, test_user.id, make_song("vid1", "Radiohead"))

        songs = db.query(SongModel).filter(SongModel.id == "vid1").all()
        assert len(songs) == 1

    def test_records_play_duration(self, db: Session, test_user: UserModel) -> None:
        result = record(
            db, test_user.id, make_song("vid1", "Radiohead"), play_duration=30
        )
        assert result["play_duration"] == 30


class TestGetHistory:
    def test_paginated(self, db: Session, test_user: UserModel) -> None:
        for i in range(3):
            record(db, test_user.id, make_song(f"vid{i}", "Radiohead"))

        result = (
            HistoryService(db)
            .get_history(user_id=test_user.id, page=1, page_size=2)
            .model_dump()
        )
        assert result["total"] == 3
        assert len(result["items"]) == 2

        page2 = (
            HistoryService(db)
            .get_history(user_id=test_user.id, page=2, page_size=2)
            .model_dump()
        )
        assert len(page2["items"]) == 1

    def test_recent(self, db: Session, test_user: UserModel) -> None:
        for i in range(3):
            record(db, test_user.id, make_song(f"vid{i}", "Radiohead"))

        recent = [
            e.model_dump()
            for e in HistoryService(db).get_recent(user_id=test_user.id, limit=2)
        ]
        assert len(recent) == 2
        assert recent[0]["song"]["id"] == "vid2"


class TestGetStats:
    def test_aggregates(self, db: Session, test_user: UserModel) -> None:
        record(db, test_user.id, make_song("vid1", "Radiohead"), play_duration=60)
        record(db, test_user.id, make_song("vid2", "Coldplay"), play_duration=30)

        stats = HistoryService(db).get_stats(user_id=test_user.id).model_dump()
        assert stats["total_plays"] == 2
        assert stats["total_play_time"] == 90
        assert len(stats["plays_last_30_days"]) == 1
        assert stats["top_songs"][0]["count"] == 1
        assert {t["name"] for t in stats["top_artists"]} == {"Radiohead", "Coldplay"}

    def test_old_entries_excluded_from_daily(
        self, db: Session, test_user: UserModel
    ) -> None:
        old = datetime.now(UTC) - timedelta(days=45)
        db.add(
            ListeningHistoryModel(
                user_id=test_user.id,
                song_id="vid1",
                played_at=old,
            )
        )
        db.commit()
        record(db, test_user.id, make_song("vid2", "Radiohead"))

        stats = HistoryService(db).get_stats(user_id=test_user.id).model_dump()
        assert stats["total_plays"] == 2
        assert len(stats["plays_last_30_days"]) == 1


class TestRecentlyPlayed:
    def test_one_row_per_song_newest_first_with_sql_paging(
        self, db: Session, test_user: UserModel
    ) -> None:
        base = datetime.now(UTC) - timedelta(hours=1)
        for minutes, song in [(1, "a"), (2, "b"), (3, "a"), (4, "c")]:
            record(
                db,
                test_user.id,
                make_song(song, "Radiohead"),
                played_at=base + timedelta(minutes=minutes),
            )

        page = HistoryService(db).get_recently_played(
            user_id=test_user.id, page=1, page_size=2
        )
        assert page.total == 3
        assert [item.song.id for item in page.items if item.song] == ["c", "a"]
        second = HistoryService(db).get_recently_played(
            user_id=test_user.id, page=2, page_size=2
        )
        assert [item.song.id for item in second.items if item.song] == ["b"]
