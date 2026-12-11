"""sqladmin data console, mounted at ``/sqladmin``.

The React admin UI owns ``/admin``; this raw table console lives under its own
prefix so reloading a React ``/admin/*`` route never lands here.
"""

from fastapi import FastAPI
from sqladmin import Admin
from sqlalchemy.engine import Engine

from app.admin_panel.auth import AdminAuth
from app.admin_panel.playback import PlaybackStateAdmin
from app.admin_panel.playlists import PlaylistAdmin
from app.admin_panel.songs import SongAdmin
from app.admin_panel.users import UserAdmin
from app.core.config import settings

SQLADMIN_BASE_URL = "/sqladmin"


def setup_admin(app: FastAPI, engine: Engine) -> Admin:
    authentication_backend = AdminAuth(secret_key=settings.SESSION_SECRET_KEY)
    admin = Admin(
        app,
        engine,
        base_url=SQLADMIN_BASE_URL,
        title="Melora Admin",
        authentication_backend=authentication_backend,
    )
    admin.add_view(SongAdmin)
    admin.add_view(PlaylistAdmin)
    admin.add_view(PlaybackStateAdmin)
    admin.add_view(UserAdmin)
    return admin
