"""CLI: hide catalog artists that are plain or podcast YouTube channels.

Usage:
    python -m app.scripts.prune_non_artist_channels          # dry run (default)
    python -m app.scripts.prune_non_artist_channels --apply  # unpublish them

Unpublishing is reversible (set is_published back in the admin) and keeps the
artist's linked songs. Artists whose name matches a YouTube Music artist are
kept, and with --apply their YouTube Music artist id is recorded.

Exit codes:
    0  done (nothing found, or --apply)
    1  dry run found artists that --apply would unpublish
"""

from __future__ import annotations

import argparse
from typing import TYPE_CHECKING

# Register every ORM model before any query runs (see app/db/registry.py).
from app.db import registry  # noqa: F401
from app.db.session import SessionLocal
from app.features.artists.channel_audit import audit_non_artist_channels

if TYPE_CHECKING:
    from collections.abc import Sequence


def main(argv: Sequence[str] | None = None) -> None:
    parser = argparse.ArgumentParser(
        description="Unpublish catalog artists that are plain/podcast channels.",
    )
    parser.add_argument(
        "--apply",
        action="store_true",
        help="Unpublish them (default is a dry run that only reports)",
    )
    args = parser.parse_args(argv)

    with SessionLocal() as db:
        report = audit_non_artist_channels(db, apply=args.apply)

    print(f"Checked {report.checked} artist(s) with a YouTube channel.")
    for slug, name, channel_id in report.non_artists:
        action = "unpublished" if args.apply else "would unpublish"
        print(f"  {action}: {name} ({slug}, {channel_id})")
    for slug in report.linked:
        action = "linked" if args.apply else "would link"
        print(f"  kept, {action} YouTube Music artist by name: {slug}")
    if report.unknown:
        print(
            f"  skipped {len(report.unknown)} (YouTube Music unreachable): "
            + ", ".join(report.unknown)
        )
    if not args.apply and report.non_artists:
        print("Dry run: re-run with --apply to unpublish.")
        raise SystemExit(1)


if __name__ == "__main__":
    main()
