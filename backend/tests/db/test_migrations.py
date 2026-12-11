"""Every migration must apply cleanly to a fresh database (SQLite)."""

from pathlib import Path

from alembic.config import Config
from sqlalchemy import create_engine, inspect

from alembic import command

BACKEND_DIR = Path(__file__).resolve().parents[2]


def _config(connection) -> Config:
    config = Config(str(BACKEND_DIR / "alembic.ini"))
    config.set_main_option("script_location", str(BACKEND_DIR / "alembic"))
    config.attributes["connection"] = connection
    config.attributes["configure_logger"] = False
    return config


def test_upgrade_downgrade_upgrade_on_fresh_sqlite(tmp_path: Path) -> None:
    engine = create_engine(f"sqlite:///{tmp_path / 'fresh.db'}")
    with engine.begin() as connection:
        command.upgrade(_config(connection), "head")
    with engine.begin() as connection:
        command.downgrade(_config(connection), "-1")
    with engine.begin() as connection:
        command.upgrade(_config(connection), "head")

    inspector = inspect(engine)
    columns = {c["name"] for c in inspector.get_columns("users")}
    assert "token_version" in columns
    indexes = {i["name"] for i in inspector.get_indexes("listening_history")}
    assert "ix_listening_history_user_played_at" in indexes
