"""YouTube channel id parsing."""

from __future__ import annotations

import re

_CHANNEL_ID_RE = re.compile(r"^UC[A-Za-z0-9_-]{22}$")


def normalize_channel_id(channel_id: str | None) -> str | None:
    """A bare ``UC...`` channel id from an id or channel URL, else ``None``."""
    if not channel_id:
        return None
    channel_id = channel_id.strip()
    if channel_id.startswith("http"):
        match = re.search(r"(?:channel/|@)([^/\s]+)", channel_id)
        if match:
            channel_id = match.group(1)
    if not channel_id or not _CHANNEL_ID_RE.match(channel_id):
        return None
    return channel_id
