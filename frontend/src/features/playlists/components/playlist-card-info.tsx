import type { PlaylistCollectionController } from "@/features/playlists/hooks/use-playlist-collection"
import { cn } from "@/shared/lib/cn"
import { formatDuration } from "@/shared/lib/format"
import type { Playlist } from "@/shared/types"
import { Eye, EyeOff, Heart, Users } from "lucide-react"

interface PlaylistCardInfoProps {
    playlist: Playlist
    collection: PlaylistCollectionController
}

export function PlaylistCardInfo({ playlist, collection }: PlaylistCardInfoProps) {
    const songCount = playlist.song_count ?? playlist.songs?.length ?? 0
    const expanded = collection.expandedDescriptionId === playlist.id

    return (
        <>
            <div className='flex items-center gap-1.5'>
                <h3 className='truncate text-sm font-semibold capitalize dark:text-white'>
                    {playlist.name}
                </h3>
                {playlist.visibility === "public" ? (
                    <span
                        className='flex shrink-0 items-center gap-1 rounded-full bg-emerald-100 px-1.5 py-0.5 text-[10px] font-medium text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400'
                        title='Public playlist'
                    >
                        <Eye className='h-3 w-3' />
                    </span>
                ) : (
                    <span
                        className='bg-ink-100 text-ink-500 dark:text-ink-400 flex shrink-0 items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-medium dark:bg-white/10'
                        title='Private playlist'
                    >
                        <EyeOff className='h-3 w-3' />
                    </span>
                )}
                {(playlist.follower_count ?? 0) > 0 && (
                    <span
                        className='text-ink-400 inline-flex shrink-0 items-center gap-1 text-[10px] leading-none font-medium'
                        title='Followers'
                    >
                        <Heart className='block h-3 w-3 shrink-0' />
                        <span className='relative top-px inline-flex items-center leading-none tabular-nums'>
                            {playlist.follower_count}
                        </span>
                    </span>
                )}
                {playlist.is_collaborative && (
                    <span
                        className='flex shrink-0 items-center gap-1 rounded-full bg-purple-100 px-1.5 py-0.5 text-[10px] font-medium text-purple-700 dark:bg-purple-950 dark:text-purple-400'
                        title='Collaborative playlist'
                    >
                        <Users className='h-3 w-3' />
                    </span>
                )}
            </div>
            <p className='text-fg-muted mt-0.5 text-xs'>
                {songCount} {songCount === 1 ? "song" : "songs"} ·{" "}
                {formatDuration(playlist.total_duration ?? 0)}
            </p>
            {playlist.description && (
                <button
                    type='button'
                    onClick={() => collection.toggleDescription(playlist.id)}
                    aria-expanded={expanded}
                    className={cn(
                        "text-ink-400 hover:text-primary dark:text-ink-500 relative z-10 mt-1 cursor-pointer text-left text-xs transition-colors",
                        !expanded && "line-clamp-2",
                    )}
                    title={expanded ? "Show less" : "Show more"}
                >
                    {playlist.description}
                </button>
            )}
        </>
    )
}
