"""Find catalog artists that are really plain or podcast YouTube channels.

Imports now reject such channels (see ``YouTubeArtistService.import_artist``);
this audit cleans up the ones added before that check existed. It applies the
same rule: an artist is kept if its channel is a YouTube Music artist page or
an artist with exactly its name exists on YouTube Music. Matches are recorded
as ``ytmusic_artist_id`` so their releases resolve from then on.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import TYPE_CHECKING

from app.features.artists.discography import ArtistDiscographyService
from app.features.artists.models import ArtistModel

if TYPE_CHECKING:
    from sqlalchemy.orm import Session


@dataclass
class ChannelAuditReport:
    checked: int = 0
    # (slug, name, youtube_channel_id) of plain/podcast channels
    non_artists: list[tuple[str, str, str]] = field(default_factory=list)
    # slugs whose YouTube Music artist id was found by name and recorded
    linked: list[str] = field(default_factory=list)
    # slugs skipped because YouTube Music couldn't be reached
    unknown: list[str] = field(default_factory=list)
    unpublished: int = 0


def audit_non_artist_channels(
    db: Session,
    *,
    apply: bool = False,
    discography: ArtistDiscographyService | None = None,
) -> ChannelAuditReport:
    """Report (and with ``apply``, unpublish) plain/podcast channel artists.

    Only published artists with a YouTube channel and no known YouTube Music
    artist id are checked. Unpublishing is reversible and keeps linked songs.
    """
    discography = discography or ArtistDiscographyService(db)
    report = ChannelAuditReport()
    artists = (
        db.query(ArtistModel)
        .filter(ArtistModel.is_published.is_(True))
        .order_by(ArtistModel.name)
        .all()
    )
    for artist in artists:
        external = dict(artist.external_ids or {})
        channel_id = external.get("youtube_channel_id")
        if not channel_id or external.get("ytmusic_artist_id"):
            continue
        report.checked += 1

        is_artist = discography.ytmusic.is_artist_page(channel_id)
        if is_artist is None:
            report.unknown.append(artist.slug)
            continue
        if is_artist:
            continue

        ytmusic_artist_id = discography.find_ytmusic_artist_id(artist.name)
        if ytmusic_artist_id is not None:
            report.linked.append(artist.slug)
            if apply:
                external["ytmusic_artist_id"] = ytmusic_artist_id
                artist.external_ids = external
            continue

        report.non_artists.append((artist.slug, artist.name, channel_id))
        if apply:
            artist.is_published = False
            report.unpublished += 1

    if apply:
        db.commit()
    return report
