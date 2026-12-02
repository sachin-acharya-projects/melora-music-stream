import { GenreMixActions } from "@/features/radio/components/genre-mix-actions"
import { SeedChip } from "@/features/radio/components/seed-chip"
import type { GenrePicker } from "@/features/radio/hooks/use-genre-picker"
import type { RadioStationController } from "@/features/radio/hooks/use-radio-station"
import { QueryState, type QueryLike } from "@/shared/ui/query-state"
import { Spinner } from "@/shared/ui/spinner"
import { Search, Sparkles } from "lucide-react"

const OUTLINE_BUTTON =
    "flex h-9 cursor-pointer items-center gap-2 rounded-xl border bg-surface px-4 text-sm font-medium transition-all hover:border-brand-300 hover:text-primary disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/10 dark:text-white"

interface GenreBrowserProps {
    query: QueryLike
    genreCount: number
    picker: GenrePicker
    radio: RadioStationController
}

export function GenreBrowser({ query, genreCount, picker, radio }: GenreBrowserProps) {
    return (
        <section className='mb-10'>
            <div className='mb-4 flex flex-wrap items-center justify-between gap-3'>
                <div>
                    <h2 className='text-lg font-bold dark:text-white'>Browse genres</h2>
                    <p className='text-fg-muted mt-0.5 text-xs'>
                        Pick one or several genres to mix into a single station
                    </p>
                </div>
                {picker.selected.length > 0 && <GenreMixActions picker={picker} radio={radio} />}
            </div>

            <QueryState
                query={query}
                errorClassName='py-10'
                loading={
                    <div className='flex justify-center py-10'>
                        <Spinner size='lg' className='text-primary-hover' />
                    </div>
                }
                isEmpty={genreCount === 0}
                empty={
                    <p className='text-fg-muted text-sm'>Genre catalog unavailable right now.</p>
                }
            >
                <div className='relative mb-4'>
                    <Search className='text-ink-400 pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2' />
                    <input
                        type='text'
                        aria-label='Filter genres'
                        value={picker.query}
                        onChange={(e) => picker.setQuery(e.target.value)}
                        placeholder='Filter genres…'
                        className='bg-surface focus:border-brand-400 h-9 w-full max-w-64 cursor-text rounded-xl border pr-3 pl-9 text-sm transition-all focus:outline-none dark:border-white/10 dark:text-white'
                    />
                </div>
                {picker.filtered.length === 0 ? (
                    <p className='text-fg-muted text-sm'>No genres match "{picker.query}".</p>
                ) : (
                    <>
                        <div className='flex flex-wrap items-center gap-2'>
                            {picker.visible.map((genre) => (
                                <SeedChip
                                    key={genre}
                                    selected={picker.selected.includes(genre)}
                                    loading={radio.isGenerating("genre", genre)}
                                    onClick={() => picker.toggle(genre)}
                                >
                                    {genre}
                                </SeedChip>
                            ))}
                        </div>
                        {picker.canExpand && (
                            <button
                                type='button'
                                onClick={picker.toggleShowAll}
                                className={`mt-3 ${OUTLINE_BUTTON}`}
                            >
                                {picker.showAll ? "Show less" : `Show all (${genreCount})`}
                            </button>
                        )}
                    </>
                )}
                <button
                    type='button'
                    onClick={() => void radio.start("genre", picker.surprise().join(","))}
                    disabled={genreCount === 0}
                    className={`mt-4 ${OUTLINE_BUTTON}`}
                >
                    <Sparkles className='text-primary h-4 w-4' />
                    Surprise me
                </button>
            </QueryState>
        </section>
    )
}
