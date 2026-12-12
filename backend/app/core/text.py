"""Text helpers shared across features."""

import unicodedata

LIKE_ESCAPE = "\\"


def escape_like(value: str) -> str:
    """Escape ``%``, ``_`` and the escape char so user input matches literally.

    Use together with ``column.ilike(pattern, escape=LIKE_ESCAPE)``.
    """
    return (
        value.replace(LIKE_ESCAPE, LIKE_ESCAPE * 2)
        .replace("%", f"{LIKE_ESCAPE}%")
        .replace("_", f"{LIKE_ESCAPE}_")
    )


def contains_pattern(value: str) -> str:
    """``%value%`` with wildcards in ``value`` escaped."""
    return f"%{escape_like(value)}%"


def normalize_music_text(value: str) -> str:
    """Casefolded, accent-free letters and digits, for strict name/title matching.

    Keeps letters and digits in every script: "Beyoncé" == "Beyonce" and
    "1974 A.D." == "1974 AD", but नेपथ्य and सजन राज वैद्य stay distinct.
    (An ASCII-only filter turned every non-Latin name into "" so all of them
    compared equal.) An empty result means there's nothing to match on;
    callers must not treat two empty names as a match.
    """
    decomposed = unicodedata.normalize("NFKD", value).casefold()
    return "".join(
        ch for ch in decomposed if ch.isalnum() and not unicodedata.combining(ch)
    )
