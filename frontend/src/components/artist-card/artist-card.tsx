import { type Artist } from "@/types"
import { formatCount } from "@/lib/utils"
import { routePaths } from "@/routes"
import { Download, Heart, Loader2, Youtube } from "lucide-react"
import { useNavigate } from "react-router-dom"

interface ArtistCardProps {
    artist: Artist
    onFollow?: (artist: Artist) => void
    isFollowing?: boolean
    onImport?: (artist: Artist) => void
    isImporting?: boolean
}

export function ArtistCard({
    artist,
    onFollow,
    isFollowing,
    onImport,
    isImporting,
}: ArtistCardProps) {
    const navigate = useNavigate()

    const openArtist = () => {
        if (isImporting) return
        if (artist.is_external) {
            onImport?.(artist)
            return
        }
        navigate(routePaths.artist(artist.slug))
    }

    return (
        <div
            onClick={openArtist}
            className='bg-card border-border hover:border-primary/40 group relative cursor-pointer rounded-lg border p-4 text-center transition-[transform,box-shadow,border-color] duration-[150ms] ease-out hover:-translate-y-1 hover:shadow-lg'
        >
            <div className='relative mx-auto aspect-square w-full overflow-hidden rounded-full'>
                {artist.thumbnail_url ? (
                    <img
                        src={artist.thumbnail_url}
                        alt={artist.name}
                        loading='lazy'
                        decoding='async'
                        referrerPolicy='no-referrer'
                        className='h-full w-full object-cover'
                    />
                ) : (
                    <div className='bg-primary-soft text-primary flex h-full w-full items-center justify-center'>
                        <span className='text-4xl font-bold'>
                            {artist.name.charAt(0).toUpperCase()}
                        </span>
                    </div>
                )}
                <div className='absolute inset-0 bg-black/0 transition-colors group-hover:bg-black/20' />
            </div>
            {artist.is_from_youtube && (
                <span
                    className='bg-primary text-primary-foreground absolute top-2 left-2 z-10 flex h-6 w-6 items-center justify-center rounded-full shadow-md'
                    aria-label='YouTube artist'
                >
                    <Youtube className='h-3.5 w-3.5' />
                </span>
            )}

            <h3 className='text-foreground mt-3 truncate text-sm font-semibold capitalize'>
                {artist.name}
            </h3>
            {artist.reason && (
                <p className='bg-primary-soft text-primary mt-1 inline-block max-w-full truncate rounded-full px-2 py-0.5 text-[10px] font-medium'>
                    {artist.reason}
                </p>
            )}
            <p className='text-muted-foreground mt-1 text-xs'>
                {artist.play_count != null
                    ? `${artist.play_count} ${artist.play_count === 1 ? "play" : "plays"}`
                    : artist.subscribers != null
                      ? `${formatCount(artist.subscribers)} subscribers`
                      : `${artist.follower_count.toLocaleString()} ${
                            artist.follower_count === 1 ? "follower" : "followers"
                        }`}
            </p>
            {artist.subscribers != null && (
                <p className='text-muted-foreground mt-0.5 text-[11px]'>
                    {artist.follower_count.toLocaleString()}{" "}
                    {artist.follower_count === 1 ? "follower" : "followers"}
                </p>
            )}

            {artist.is_external && onImport && (
                <span className='bg-primary-soft text-primary mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium'>
                    {isImporting ? (
                        <Loader2 className='h-3 w-3 animate-spin' />
                    ) : (
                        <Download className='h-3 w-3' />
                    )}
                    {isImporting ? "Importing..." : "Click to import"}
                </span>
            )}

            {onFollow && !artist.is_external && (
                <button
                    onClick={(e) => {
                        e.stopPropagation()
                        onFollow(artist)
                    }}
                    disabled={isFollowing}
                    className={`absolute top-2 right-2 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border shadow-lg backdrop-blur-sm transition-all hover:scale-110 disabled:cursor-not-allowed disabled:opacity-60 ${
                        artist.is_following
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-white/40 bg-black/40 text-white"
                    }`}
                    aria-label={artist.is_following ? "Unfollow" : "Follow"}
                >
                    {isFollowing ? (
                        <Loader2 className='h-4 w-4 animate-spin' />
                    ) : (
                        <Heart className={`h-4 w-4 ${artist.is_following ? "fill-current" : ""}`} />
                    )}
                </button>
            )}
        </div>
    )
}
