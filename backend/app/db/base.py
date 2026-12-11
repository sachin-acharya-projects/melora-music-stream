"""Declarative base and shared model mixins."""

import re
import uuid
from datetime import UTC, datetime
from typing import Annotated

from sqlalchemy import DateTime, String
from sqlalchemy.orm import DeclarativeBase, Mapped, declared_attr, mapped_column


def utcnow() -> datetime:
    """Timezone-aware current UTC time."""
    return datetime.now(UTC)


def utcnow_naive() -> datetime:
    """Current UTC time without tzinfo, for comparisons with naive DB columns.

    Most columns are ``DateTime`` without timezone, so SQLite (and Postgres
    ``timestamp without time zone``) hand back naive values that are UTC by
    convention. Compare against this, never against local time.
    """
    return datetime.now(UTC).replace(tzinfo=None)


class Base(DeclarativeBase):
    """Core SQLAlchemy Declarative Base"""


class TimestampMixin:
    """Mixin for audit fields"""

    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=utcnow, onupdate=utcnow
    )


class UUIDMixin:
    """Mixin for UUID primary key"""

    # No index=True: the primary key is already indexed; an extra ix_<table>_id
    # index only costs writes.
    id: Mapped[str] = mapped_column(
        String, primary_key=True, default=lambda: str(uuid.uuid4())
    )


class BaseModel(Base, TimestampMixin, UUIDMixin):
    """
    Application's Base Model.
    Inherits from SQLAlchemy's Base and our shared Mixins.
    """

    __abstract__ = True

    _override_tablename: Annotated[
        str | None,
        "Override the generated __tablename__",
    ] = None

    @declared_attr.directive
    def __tablename__(cls) -> str:  # noqa: N805
        if cls._override_tablename:
            return cls._override_tablename

        # Convert CamelCase to snake_case and remove "Model" suffix if present
        name = cls.__name__
        if name.endswith("Model"):
            name = name[:-5]
        # Handle CamelCase to snake_case and pluralize
        snake_name = re.sub(r"(?<!^)(?=[A-Z])", "_", name).lower()
        return f"{snake_name}s"
