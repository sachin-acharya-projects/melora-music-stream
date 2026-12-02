"""Engine, session factory and the request-scoped ``get_db`` dependency."""

from collections.abc import Generator
from typing import Any

from sqlalchemy import create_engine, event
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import settings

# For SQLite, allow the connection to be shared across threads and wait up to
# 30s for a busy DB instead of failing fast with SQLITE_BUSY.
is_sqlite = settings.DATABASE_URL.startswith("sqlite")
_connect_args: dict[str, Any] = (
    {"check_same_thread": False, "timeout": 30} if is_sqlite else {}
)

engine = create_engine(
    settings.DATABASE_URL,
    connect_args=_connect_args,
    pool_pre_ping=True,
)


def _set_sqlite_pragmas(
    dbapi_connection: Any,  # noqa: ANN401 - DB-API connection is untyped
    _connection_record: object,
) -> None:
    """Tune SQLite for concurrent reads/writes.

    WAL lets readers proceed while a writer holds the lock and keeps our
    threadpool workers from tripping over each other; busy_timeout is a second
    line of defense on top of the sqlite3 ``timeout`` above.
    """
    cursor = dbapi_connection.cursor()
    cursor.execute("PRAGMA journal_mode=WAL")
    cursor.execute("PRAGMA synchronous=NORMAL")
    cursor.execute("PRAGMA busy_timeout=30000")
    cursor.execute("PRAGMA foreign_keys=ON")
    cursor.close()


if is_sqlite:
    event.listen(engine, "connect", _set_sqlite_pragmas)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def get_db() -> Generator[Session]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
