"""Text helpers shared by repositories."""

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
