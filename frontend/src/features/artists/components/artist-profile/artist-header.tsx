import { cn } from "@/shared/lib/cn"
import type { Artist } from "@/shared/types"
import { ImageWithFallback } from "@/shared/ui/image-with-fallback"
import { Heart, Info, Loader2, Play, Shuffle, Youtube } from "lucide-react"

interface ArtistHeaderProps {
    artist: Artist
    canPlay: boolean
    isFollowPending: boolean
    onPlay: () => void
    onShuffle: () => void
    onToggleFollow: () => void
    onShowMoreInfo: () => void
}

const OUTLINE_BUTTON =
    "flex h-10 cursor-pointer items-center gap-2 rounded-xl border bg-surface px-4 text-sm font-medium transition-all hover:border-brand-200 disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/10 dark:text-white"

export function ArtistHeader({
    artist,
    canPlay,
    isFollowPending,
    onPlay,
    onShuffle,
    onToggleFollow,
    onShowMoreInfo,
}: ArtistHeaderProps) {
    return (
        <div className='mb-8 flex flex-col items-center gap-6 sm:flex-row sm:items-end'>
            <div className='shrink-0'>
                <ImageWithFallback
                    src={artist.thumbnail_url}
                    alt={artist.name}
                    className='h-44 w-44 rounded-full shadow-lg sm:h-56 sm:w-56'
                    fallback={
                        <span className='text-6xl font-bold text-white'>
                            {artist.name.charAt(0).toUpperCase()}
                        </span>
                    }
                />
            </div>

            <div className='min-w-0 flex-1 text-center sm:text-left'>
                <div className='flex flex-wrap items-center justify-center gap-2 sm:justify-start'>
                    <h1 className='m-0 text-3xl leading-none font-bold capitalize dark:text-white'>
                        {artist.name}
                    </h1>
                    {artist.is_from_youtube && (
                        <span className='bg-brand-100 text-primary-hover dark:bg-brand-950 dark:text-brand-400 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium'>
                            <Youtube className='h-3.5 w-3.5' /> YouTube
                        </span>
                    )}
                </div>
                <p className='text-fg-muted mt-1 text-sm'>
                    {artist.follower_count.toLocaleString()}{" "}
                    {artist.follower_count === 1 ? "follower" : "followers"}
                    {artist.monthly_listeners != null &&
                        ` · ${artist.monthly_listeners.toLocaleString()} monthly listeners`}
                </p>

                {artist.genres.length > 0 && (
                    <div className='mt-2 flex flex-wrap items-center justify-center gap-1.5 sm:justify-start'>
                        {artist.genres.map((genre) => (
                            <span
                                key={genre}
                                className='bg-ink-100 text-ink-600 dark:text-ink-300 rounded-full px-2.5 py-0.5 text-xs font-medium dark:bg-white/10'
                            >
                                {genre}
                            </span>
                        ))}
                    </div>
                )}

                {artist.bio && (
                    <p className='text-fg-muted mt-3 line-clamp-2 max-w-xl text-sm'>{artist.bio}</p>
                )}

                <div className='mt-4 flex flex-wrap items-center justify-center gap-2 sm:justify-start'>
                    <button
                        type='button'
                        onClick={onPlay}
                        disabled={!canPlay}
                        className='bg-primary-hover hover:bg-primary-active flex h-10 cursor-pointer items-center gap-2 rounded-xl px-4 text-sm font-medium text-white transition-colors disabled:cursor-not-allowed disabled:opacity-50'
                    >
                        <Play className='h-4 w-4 translate-x-0.5 fill-current' /> Play
                    </button>
                    <button
                        type='button'
                        onClick={onShuffle}
                        disabled={!canPlay}
                        className={OUTLINE_BUTTON}
                    >
                        <Shuffle className='h-4 w-4' /> Shuffle
                    </button>
                    <button
                        type='button'
                        onClick={onToggleFollow}
                        disabled={isFollowPending}
                        aria-pressed={artist.is_following}
                        className={cn(
                            OUTLINE_BUTTON,
                            artist.is_following &&
                                "border-brand-200 bg-primary-soft text-primary-hover hover:bg-brand-100 dark:border-brand-900 dark:bg-brand-950 dark:text-brand-400",
                        )}
                    >
                        {isFollowPending ? (
                            <Loader2 className='h-4 w-4 animate-spin' />
                        ) : (
                            <Heart
                                className={cn(
                                    "h-4 w-4",
                                    artist.is_following && "fill-primary text-primary",
                                )}
                            />
                        )}
                        {artist.is_following ? "Following" : "Follow"}
                    </button>
                    {artist.more_info && (
                        <button type='button' onClick={onShowMoreInfo} className={OUTLINE_BUTTON}>
                            <Info className='h-4 w-4' /> More Info
                        </button>
                    )}
                </div>
            </div>
        </div>
    )
}
