import { cn } from "@/shared/lib/cn"
import { formatDuration } from "@/shared/lib/format"
import { PlayingBars } from "@/shared/ui/song-row/playing-bars"
import type { SongRowProps } from "@/shared/ui/song-row/types"
import { SongThumb } from "@/shared/ui/song-thumb"
import type { ReactNode } from "react"

export function SongRowQueue({
    song,
    onPlay,
    trailing,
    active = false,
    playing = false,
    activeRef,
    className,
    handle,
}: SongRowProps & { handle?: ReactNode }) {
    return (
        <div
            className={cn(
                "flex w-full items-center gap-2 rounded-2xl p-2 transition-all select-none",
                active
                    ? "bg-primary-soft text-primary-hover shadow-sm dark:bg-brand-100/20"
                    : "hover:bg-ink-50 dark:text-ink-300 dark:hover:bg-white/5",
                className,
            )}
        >
            {handle}
            <button
                type='button'
                ref={activeRef}
                onClick={onPlay}
                aria-current={active ? "true" : undefined}
                className='flex min-w-0 flex-1 cursor-pointer items-center gap-4 rounded-xl text-left focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none'
            >
                <div className='relative h-14 w-14 shrink-0 overflow-hidden rounded-xl'>
                    <SongThumb song={song} />
                    {active && playing && <PlayingBars />}
                </div>
                <div className='min-w-0 flex-1 overflow-hidden'>
                    <p className='truncate font-semibold dark:text-white'>{song.title}</p>
                    <p className='truncate text-xs opacity-70 dark:text-ink-400'>{song.uploader}</p>
                </div>
                <span className='pr-2 text-xs whitespace-nowrap opacity-60 dark:text-ink-500'>
                    {formatDuration(song.duration)}
                </span>
            </button>
            {trailing}
        </div>
    )
}
