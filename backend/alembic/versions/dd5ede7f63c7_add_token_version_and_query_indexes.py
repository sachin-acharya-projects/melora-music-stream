"""add token version and query indexes

Revision ID: dd5ede7f63c7
Revises: c2d3e4f5a6b7
Create Date: 2026-12-02 14:02:24.720136

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import sqlite

# revision identifiers, used by Alembic.
revision: str = 'dd5ede7f63c7'
down_revision: Union[str, None] = 'c2d3e4f5a6b7'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Token revocation counter plus indexes for hot per-user queries.

    Autogenerate also reports pre-existing drift (e.g. ``ix_<table>_id``
    indexes declared by the UUID mixin); that is intentionally out of scope.
    """
    with op.batch_alter_table("users") as batch_op:
        batch_op.add_column(
            sa.Column("token_version", sa.Integer(), nullable=False, server_default="0")
        )
    op.create_index(
        "ix_listening_history_user_played_at",
        "listening_history",
        ["user_id", "played_at"],
        unique=False,
    )
    # Expression indexes are supported by both PostgreSQL and SQLite (3.9+).
    dialect = op.get_bind().dialect.name
    if dialect in {"postgresql", "sqlite"}:
        op.create_index(
            "ix_songs_uploader_lower",
            "songs",
            [sa.text("lower(uploader)")],
            unique=False,
        )


def downgrade() -> None:
    dialect = op.get_bind().dialect.name
    if dialect in {"postgresql", "sqlite"}:
        op.drop_index("ix_songs_uploader_lower", table_name="songs")
    op.drop_index(
        "ix_listening_history_user_played_at", table_name="listening_history"
    )
    with op.batch_alter_table("users") as batch_op:
        batch_op.drop_column("token_version")
