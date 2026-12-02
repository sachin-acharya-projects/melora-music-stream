import { formatDuration } from "@/shared/lib/format"
import type { Song } from "@/shared/types"
import { Check, Plus } from "lucide-react"

interface SearchAddResultsProps {
    results: Song[]
    addedIds: Set<string>
    addDisabled: boolean
    addAllDisabled: boolean
    onAdd: (song: Song) => void
    onAddAll: () => void
}

export function SearchAddResults({
    results,
    addedIds,
    addDisabled,
    addAllDisabled,
    onAdd,
    onAddAll,
}: SearchAddResultsProps) {
    return (
        <div className='flex flex-col gap-2'>
            <div className='flex items-center justify-between'>
                <p className='text-xs font-medium text-ink-500'>
                    {results.length} {results.length === 1 ? "result" : "results"}
                </p>
                <button
                    onClick={onAddAll}
                    disabled={addAllDisabled}
                    className='flex cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-primary-hover transition-colors hover:bg-primary-soft disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-brand-950'
                >
                    <Plus className='h-3.5 w-3.5' /> Add all
                </button>
            </div>

            {results.map((song) => {
                const added = addedIds.has(song.id)
                return (
                    <div
                        key={song.id}
                        className='flex items-center gap-3 rounded-xl border border-ink-100 bg-surface p-2 dark:border-white/10'
                    >
                        <img
                            src={song.thumbnail}
                            alt={song.title}
                            loading='lazy'
                            decoding='async'
                            referrerPolicy='no-referrer'
                            className='h-11 w-[70px] shrink-0 rounded-lg object-cover'
                        />
                        <div className='min-w-0 flex-1'>
                            <h3 className='truncate text-sm font-semibold dark:text-white'>
                                {song.title || "Unknown Title"}
                            </h3>
                            <p className='truncate text-xs text-fg-muted'>
                                {song.uploader || "Unknown Artist"} ·{" "}
                                {formatDuration(song.duration)}
                            </p>
                        </div>
                        {added ? (
                            <span className='flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400'>
                                <Check className='h-4 w-4' />
                            </span>
                        ) : (
                            <button
                                onClick={() => onAdd(song)}
                                disabled={addDisabled}
                                aria-label={`Add ${song.title} to playlist`}
                                className='flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-ink-400 transition-colors hover:bg-primary-soft hover:text-primary-hover disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-brand-950'
                                title='Add to playlist'
                            >
                                <Plus className='h-4 w-4' />
                            </button>
                        )}
                    </div>
                )
            })}
        </div>
    )
}
