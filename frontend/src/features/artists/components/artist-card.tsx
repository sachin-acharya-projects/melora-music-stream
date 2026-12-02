import type { Artist } from "@/shared/types"
import { formatCount } from "@/shared/lib/format"
import { Check, Download, Heart, Loader2, Youtube } from "lucide-react"
import { useNavigate } from "react-router-dom"

interface ArtistCardProps {
    artist: Artist
    onFollow?: (artist: Artist) => void
    isFollowing?: boolean
    onImport?: (artist: Artist) => void
    isImporting?: boolean
    isImported?: boolean
    compact?: boolean
}

export function ArtistCard({
    artist,
    onFollow,
    isFollowing,
    onImport,
    isImporting,
    isImported,
    compact = false,
}: ArtistCardProps) {
    const navigate = useNavigate()

    const openArtist = () => {
        if (isImporting || isImported) return
        if (artist.is_external) {
            onImport?.(artist)
            return
        }
        navigate(`/artists/${artist.slug}`)
    }

    return (
        <div
            className={`group border-line bg-surface hover:border-brand-300 relative cursor-pointer rounded-2xl border text-center shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg ${compact ? "p-3" : "p-4"}`}
        >
            <div
                className={`relative mx-auto aspect-square w-full overflow-hidden rounded-full ${compact ? "max-w-36" : ""}`}
            >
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
                    <div className='from-brand-400 to-primary-hover flex h-full w-full items-center justify-center bg-gradient-to-br'>
                        <span className='text-4xl font-bold text-white'>
                            {artist.name.charAt(0).toUpperCase()}
                        </span>
                    </div>
                )}
                <div className='absolute inset-0 bg-black/0 transition-colors group-hover:bg-black/20' />
            </div>
            {artist.is_from_youtube && (
                <span
                    className='bg-primary-hover absolute top-2 left-2 z-10 flex h-6 w-6 items-center justify-center rounded-full shadow-md'
                    title='YouTube artist'
                >
                    <Youtube className='h-3.5 w-3.5 text-white' />
                </span>
            )}

            <h3
                className={`${compact ? "mt-2" : "mt-3"} truncate text-sm font-semibold capitalize dark:text-white`}
            >
                {artist.name}
            </h3>
            {artist.reason && (
                <p className='bg-primary-soft text-primary-hover dark:bg-brand-950 dark:text-brand-400 mt-1 inline-block max-w-full truncate rounded-full px-2 py-0.5 text-[10px] font-medium'>
                    {artist.reason}
                </p>
            )}
            <p className='text-fg-muted mt-1 text-xs'>
                {artist.play_count != null
                    ? `${artist.play_count} ${artist.play_count === 1 ? "play" : "plays"}`
                    : artist.subscribers != null
                      ? `${formatCount(artist.subscribers)} subscribers`
                      : `${artist.follower_count.toLocaleString()} ${
                            artist.follower_count === 1 ? "follower" : "followers"
                        }`}
            </p>
            {artist.subscribers != null && (
                <p className='text-fg-subtle mt-0.5 text-[11px]'>
                    {artist.follower_count.toLocaleString()}{" "}
                    {artist.follower_count === 1 ? "follower" : "followers"}
                </p>
            )}

            {compact && artist.monthly_listeners != null && artist.monthly_listeners > 0 && (
                <p className='text-fg-subtle mt-0.5 text-[11px]'>
                    {formatCount(artist.monthly_listeners)} monthly listeners
                </p>
            )}

            {artist.is_external && onImport && (
                <span className='bg-brand-100 text-primary-hover dark:bg-brand-950 dark:text-brand-400 mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium'>
                    {isImporting ? (
                        <Loader2 className='h-3 w-3 animate-spin' />
                    ) : isImported ? (
                        <Check className='h-3 w-3' />
                    ) : (
                        <Download className='h-3 w-3' />
                    )}
                    {isImporting ? "Importing..." : isImported ? "In library" : "Click to import"}
                </span>
            )}

            <button
                type='button'
                onClick={openArtist}
                aria-label={
                    artist.is_external && onImport ? `Import ${artist.name}` : `Open ${artist.name}`
                }
                className='focus-visible:ring-ring absolute inset-0 z-[1] cursor-pointer rounded-2xl focus-visible:ring-2 focus-visible:outline-none'
            />

            {onFollow && !artist.is_external && (
                <button
                    type='button'
                    aria-pressed={artist.is_following}
                    onClick={(e) => {
                        e.stopPropagation()
                        onFollow(artist)
                    }}
                    disabled={isFollowing}
                    className={`absolute top-2 right-2 z-10 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border shadow-lg backdrop-blur-sm transition-all hover:scale-110 disabled:cursor-not-allowed disabled:opacity-60 ${
                        artist.is_following
                            ? "border-primary bg-primary-hover text-white"
                            : "border-white/40 bg-black/40 text-white"
                    }`}
                    title={artist.is_following ? "Unfollow" : "Follow"}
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
