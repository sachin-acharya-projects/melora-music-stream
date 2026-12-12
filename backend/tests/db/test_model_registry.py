"""Every process entry point must leave the ORM fully configurable.

Models reference each other by class name, which only resolves if the target
model's module was imported. The API imports everything through its routers,
but the worker didn't, and it crash-looped in production with
"expression 'PlaylistModel' failed to locate a name". The in-process test
suite can't catch this because conftest imports the app, so each entry point
is imported alone in a fresh interpreter.
"""

import subprocess
import sys
from pathlib import Path

import pytest

BACKEND_DIR = Path(__file__).resolve().parents[2]


@pytest.mark.parametrize(
    "module",
    [
        "app.main",
        "app.workers.runner",
        "app.scripts.make_admin",
        "app.scripts.prune_non_artist_channels",
        "app.scripts.recording_duplicate_report",
    ],
)
def test_entry_point_alone_configures_all_mappers(module: str) -> None:
    code = (
        f"import {module}\n"
        "from sqlalchemy.orm import configure_mappers\n"
        "configure_mappers()\n"
    )
    result = subprocess.run(  # noqa: S603 - fixed interpreter and code
        [sys.executable, "-c", code],
        cwd=BACKEND_DIR,
        capture_output=True,
        text=True,
        timeout=120,
        check=False,
    )
    assert result.returncode == 0, result.stderr[-2000:]
