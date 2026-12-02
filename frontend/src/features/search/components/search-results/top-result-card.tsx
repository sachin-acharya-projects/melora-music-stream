import { topResultKey } from "@/features/search/lib/top-result"
import type { SearchTopResult } from "@/features/search/types"
import { formatDuration } from "@/shared/lib/format"
import { ImageWithFallback } from "@/shared/ui/image-with-fallback"
import { Disc3, ListMusic, Loader2, Play, Plus } from "lucide-react"

interface TopResultCardProps {
    top: SearchTopResult
    playingKey: string | null
    onPlay: (top: SearchTopResult) => void
    onQueue: (top: SearchTopResult) => Promise<void>
    onAddToPlaylist: (top: SearchTopResult) => Promise<void>
}

export function TopResultCard({
    top,
    playingKey,
    onPlay,
    onQueue,
    onAddToPlaylist,
}: TopResultCardProps) {
    return (
        <div className='border-line bg-surface flex items-center gap-5 rounded-2xl border p-5 shadow-sm'>
            <button
                type='button'
                onClick={() => onPlay(top)}
                className='group relative block shrink-0 cursor-pointer overflow-hidden rounded-xl'
                title={`Play ${top.name ?? top.title ?? ""}`}
            >
                <ImageWithFallback
                    src={top.thumbnail}
                    alt={top.name ?? top.title ?? ""}
                    className={`h-36 w-36 ${top.type === "artist" ? "rounded-full" : "rounded-xl"}`}
                    fallback={<Disc3 className='text-ink-400 h-12 w-12' />}
                />
                <span className='absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-hover:opacity-100 max-md:opacity-100'>
                    <span className='bg-primary-hover flex h-12 w-12 items-center justify-center rounded-full text-white shadow-lg'>
                        {playingKey === topResultKey("top", top) ? (
                            <Loader2 className='h-5 w-5 animate-spin' />
                        ) : (
                            <Play className='h-6 w-6 translate-x-0.5 fill-current' />
                        )}
                    </span>
                </span>
            </button>
            <div className='min-w-0'>
                <p className='text-primary text-xs font-medium tracking-wide uppercase'>
                    Top result
                </p>
                <h2 className='mt-1 truncate text-xl font-bold dark:text-white'>
                    {top.name ?? top.title ?? "Unknown"}
                </h2>
                {(top.type === "song" || top.type === "video") && (
                    <p className='text-fg-muted mt-0.5 flex items-center gap-2 truncate text-sm'>
                        <span className='truncate'>{top.uploader}</span>
                        {top.duration ? (
                            <span className='bg-ink-100 text-fg-muted shrink-0 rounded px-1.5 py-0.5 text-xs font-medium dark:bg-white/10'>
                                {formatDuration(top.duration)}
                            </span>
                        ) : null}
                    </p>
                )}
                {top.type === "album" && (
                    <p className='text-fg-muted mt-0.5 truncate text-sm'>
                        {(top.artists ?? []).join(", ") || "Album"}
                        {top.year ? ` · ${top.year}` : ""}
                    </p>
                )}
                {top.type === "playlist" && (
                    <p className='text-fg-muted mt-0.5 text-sm'>Playlist</p>
                )}
                {top.type === "artist" && <p className='text-fg-muted mt-0.5 text-sm'>Artist</p>}
                <div className='mt-3 flex items-center gap-2'>
                    <button
                        type='button'
                        onClick={() => onPlay(top)}
                        className='bg-primary-hover hover:bg-primary-active flex h-9 cursor-pointer items-center gap-2 rounded-xl px-4 text-sm font-semibold text-white transition-all active:scale-95'
                    >
                        <Play className='h-4 w-4 fill-current' />
                        Play
                    </button>
                    {top.type !== "artist" && (
                        <>
                            <button
                                type='button'
                                onClick={() => void onQueue(top)}
                                disabled={!!playingKey}
                                className='bg-ink-100 text-ink-700 hover:bg-ink-200 dark:text-ink-200 flex h-9 cursor-pointer items-center gap-2 rounded-xl px-3 text-sm font-medium transition-all active:scale-95 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-white/10 dark:hover:bg-white/20'
                                title='Add to queue'
                            >
                                {playingKey === `queue:${top.type}:${top.id ?? top.name ?? ""}` ? (
                                    <Loader2 className='h-4 w-4 animate-spin' />
                                ) : (
                                    <ListMusic className='h-4 w-4' />
                                )}
                                Queue
                            </button>
                            <button
                                type='button'
                                onClick={() => void onAddToPlaylist(top)}
                                disabled={!!playingKey}
                                className='bg-ink-100 text-ink-700 hover:bg-ink-200 dark:text-ink-200 flex h-9 cursor-pointer items-center gap-2 rounded-xl px-3 text-sm font-medium transition-all active:scale-95 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-white/10 dark:hover:bg-white/20'
                                title='Add to playlist'
                            >
                                {playingKey === `pl:${top.type}:${top.id ?? top.name ?? ""}` ? (
                                    <Loader2 className='h-4 w-4 animate-spin' />
                                ) : (
                                    <Plus className='h-4 w-4' />
                                )}
                                Playlist
                            </button>
                        </>
                    )}
                </div>
            </div>
        </div>
    )
}
