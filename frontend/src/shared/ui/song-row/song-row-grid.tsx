import { cn } from "@/shared/lib/cn"
import { formatDuration } from "@/shared/lib/format"
import { FOCUS_RING } from "@/shared/lib/focus-ring"
import { SelectedBadge } from "@/shared/ui/song-row/selected-badge"
import type { SongRowProps } from "@/shared/ui/song-row/types"
import { SongThumb } from "@/shared/ui/song-thumb"
import { Play } from "lucide-react"

export function SongRowGrid({
    song,
    onPlay,
    onActivate,
    actions = [],
    trailing,
    meta,
    selected = false,
    className,
}: SongRowProps) {
    return (
        <div
            className={cn(
                "group relative overflow-hidden rounded-xl border transition-all hover:-translate-y-1 hover:shadow-md",
                selected
                    ? "border-primary bg-primary-soft ring-primary/50 dark:bg-brand-950 ring-2"
                    : "border-ink-200 bg-surface hover:border-brand-300 dark:border-white/10",
                className,
            )}
        >
            <div className='relative aspect-video w-full overflow-hidden'>
                <SongThumb song={song} />
                <div className='absolute inset-0 z-10 flex items-center justify-center gap-3 bg-black/40 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 max-md:opacity-100'>
                    <button
                        type='button'
                        aria-label={`Play ${song.title || "song"}`}
                        title='Play Now'
                        onClick={onPlay}
                        className={cn(
                            "bg-primary-hover flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-white shadow-lg transition-transform hover:scale-110",
                            FOCUS_RING,
                        )}
                    >
                        <Play className='h-5 w-5 translate-x-0.5 fill-current' />
                    </button>
                    {actions.map(({ label, icon: Icon, onClick }) => (
                        <button
                            key={label}
                            type='button'
                            aria-label={label}
                            title={label}
                            onClick={onClick}
                            className={cn(
                                "flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-white/20 text-white shadow-lg backdrop-blur-md transition-transform hover:scale-110",
                                FOCUS_RING,
                            )}
                        >
                            <Icon className='h-5 w-5' />
                        </button>
                    ))}
                </div>
                {selected && (
                    <SelectedBadge className='absolute top-2 left-2 z-10 h-6 w-6 text-xs shadow-lg' />
                )}
                <span className='absolute right-2 bottom-2 rounded bg-black/80 px-2 py-1 text-xs text-white'>
                    {formatDuration(song.duration)}
                </span>
            </div>
            <button
                type='button'
                onClick={(event) => (onActivate ? onActivate(event) : onPlay())}
                aria-pressed={onActivate ? selected : undefined}
                className='focus-visible:after:ring-ring flex w-full cursor-pointer flex-col gap-1 p-3 text-left after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:ring-2'
            >
                <span className='line-clamp-2 text-sm font-semibold dark:text-white'>
                    {song.title || "Unknown Title"}
                </span>
                <span className='text-fg-muted text-xs'>{song.uploader || "Unknown Artist"}</span>
                {meta}
            </button>
            {trailing ? <div className='relative z-10 px-3 pb-3'>{trailing}</div> : null}
        </div>
    )
}
