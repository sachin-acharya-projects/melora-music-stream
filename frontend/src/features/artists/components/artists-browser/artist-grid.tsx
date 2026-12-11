import { ArtistCard } from "@/features/artists/components/artist-card"
import { ARTIST_GRID } from "@/features/artists/lib/artists-page-config"
import type { Artist } from "@/shared/types"

interface ArtistGridProps {
    artists: Artist[]
    onFollow: (artist: Artist) => void
    isFollowing: boolean
}

export function ArtistGrid({ artists, onFollow, isFollowing }: ArtistGridProps) {
    return (
        <div className={ARTIST_GRID}>
            {artists.map((artist) => (
                <ArtistCard
                    key={artist.id}
                    artist={artist}
                    onFollow={onFollow}
                    isFollowing={isFollowing}
                    compact
                />
            ))}
        </div>
    )
}
