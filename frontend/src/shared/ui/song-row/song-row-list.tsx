import { cn } from "@/shared/lib/cn"
import { formatDuration } from "@/shared/lib/format"
import { FOCUS_RING } from "@/shared/lib/focus-ring"
import { SelectedBadge } from "@/shared/ui/song-row/selected-badge"
import type { SongRowProps } from "@/shared/ui/song-row/types"
import { SongThumb } from "@/shared/ui/song-thumb"
import { Play } from "lucide-react"
import type { ReactNode } from "react"

export function SongRowList({
    song,
    onPlay,
    onActivate,
    actions = [],
    trailing,
    meta,
    selected = false,
    activeRef,
    className,
    handle,
}: SongRowProps & { handle?: ReactNode }) {
    return (
        <div
            className={cn(
                "group relative flex items-center gap-4 rounded-xl border p-2 transition-all select-none",
                selected
                    ? "border-primary bg-primary-soft dark:bg-brand-950"
                    : "border-ink-100 bg-surface hover:border-brand-200 dark:border-white/10",
                className,
            )}
        >
            {handle}
            <div className='relative h-14 w-24 shrink-0 overflow-hidden rounded-lg'>
                <SongThumb song={song} />
                <div className='absolute inset-0 z-10 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 max-md:opacity-100'>
                    <button
                        type='button'
                        aria-label={`Play ${song.title || "song"}`}
                        onClick={onPlay}
                        className={cn(
                            "bg-primary-hover cursor-pointer rounded-full p-1.5 text-white shadow-lg",
                            FOCUS_RING,
                        )}
                    >
                        <Play className='h-4 w-4 translate-x-0.5 fill-current' />
                    </button>
                </div>
            </div>
            <button
                type='button'
                ref={activeRef}
                onClick={(event) => (onActivate ? onActivate(event) : onPlay())}
                aria-pressed={onActivate ? selected : undefined}
                className='focus-visible:after:ring-ring min-w-0 flex-1 cursor-pointer text-left after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:ring-2'
            >
                <h3 className='truncate text-sm font-semibold dark:text-white'>
                    {song.title || "Unknown Title"}
                </h3>
                <p className='text-fg-muted truncate text-xs'>
                    {song.uploader || "Unknown Artist"}
                </p>
                {meta}
            </button>
            <div className='relative z-10 flex items-center gap-2 pr-2'>
                <span className='text-ink-400 mr-2 text-xs font-medium'>
                    {formatDuration(song.duration)}
                </span>
                {actions.map(({ label, icon: Icon, onClick }) => (
                    <button
                        key={label}
                        type='button'
                        aria-label={label}
                        title={label}
                        onClick={onClick}
                        className={cn(
                            "text-ink-400 hover:text-primary flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg transition-colors hover:bg-black/5 dark:hover:bg-white/5",
                            FOCUS_RING,
                        )}
                    >
                        <Icon className='h-4 w-4' />
                    </button>
                ))}
                {trailing}
                {selected && <SelectedBadge className='ml-2 h-5 w-5' />}
            </div>
        </div>
    )
}
