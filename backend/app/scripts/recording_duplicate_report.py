"""CLI: read-only report of canonical recordings that may be duplicates.

Usage (from backend/):
    python -m app.scripts.recording_duplicate_report              # JSON to stdout
    python -m app.scripts.recording_duplicate_report --output r.json

Never modifies the database; every candidate needs manual review. See
app/features/recordings/duplicate_report.py for the heuristics.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import TYPE_CHECKING

# Register every ORM model before any query runs (see app/db/registry.py).
from app.db import registry  # noqa: F401
from app.db.session import SessionLocal
from app.features.recordings.duplicate_report import build_report

if TYPE_CHECKING:
    from collections.abc import Sequence


def main(argv: Sequence[str] | None = None) -> None:
    parser = argparse.ArgumentParser(
        description="Generate a read-only recording duplicate report.",
    )
    parser.add_argument(
        "--output",
        type=Path,
        help="Write the JSON report to this file instead of stdout",
    )
    args = parser.parse_args(argv)

    with SessionLocal() as db:
        report = build_report(db)
    rendered = json.dumps(report, ensure_ascii=False, indent=2)
    if args.output:
        args.output.parent.mkdir(parents=True, exist_ok=True)
        args.output.write_text(rendered + "\n", encoding="utf-8")
        print(f"Report written to {args.output}")
    else:
        print(rendered)


if __name__ == "__main__":
    main()
