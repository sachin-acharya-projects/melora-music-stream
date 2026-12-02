import { statSongToSong } from "@/features/stats/lib/stat-song"
import type { TopSongStat } from "@/features/stats/types"
import { Pagination } from "@/shared/ui/pagination"
import { Music2 } from "lucide-react"
import { useState } from "react"

const SONGS_PER_PAGE = 10

interface TopSongsListProps {
    songs: TopSongStat[]
    onPlay: (songs: ReturnType<typeof statSongToSong>[], index: number) => void
}

export function TopSongsList({ songs, onPlay }: TopSongsListProps) {
    const [page, setPage] = useState(1)
    const totalPages = Math.max(1, Math.ceil(songs.length / SONGS_PER_PAGE))
    const safePage = Math.min(page, totalPages)
    const start = (safePage - 1) * SONGS_PER_PAGE
    const paged = songs.slice(start, start + SONGS_PER_PAGE)

    return (
        <section>
            <h2 className='mb-4 text-lg font-bold dark:text-white'>Top Songs</h2>
            {songs.length === 0 ? (
                <p className='text-ink-400 py-10 text-center text-sm'>No data yet.</p>
            ) : (
                <div className='border-ink-200 bg-surface flex max-h-[560px] flex-col overflow-hidden rounded-2xl border shadow-sm dark:border-white/10'>
                    <div className='flex flex-col gap-2 overflow-y-auto p-2'>
                        {paged.map((entry, offset) => (
                            <button
                                type='button'
                                key={entry.song.id}
                                onClick={() =>
                                    onPlay(
                                        songs.map((e) => statSongToSong(e.song)),
                                        start + offset,
                                    )
                                }
                                className='group border-ink-100 bg-surface hover:border-brand-200 focus-visible:ring-ring flex cursor-pointer items-center gap-3 rounded-xl border p-2 text-left transition-all focus-visible:ring-2 focus-visible:outline-none dark:border-white/10'
                            >
                                {entry.song.thumbnail ? (
                                    <img
                                        src={entry.song.thumbnail}
                                        alt=''
                                        loading='lazy'
                                        decoding='async'
                                        referrerPolicy='no-referrer'
                                        className='h-10 w-10 shrink-0 rounded-lg object-cover'
                                    />
                                ) : (
                                    <span className='from-brand-400 to-brand-600 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br'>
                                        <Music2 className='h-5 w-5 text-white' aria-hidden />
                                    </span>
                                )}
                                <span className='min-w-0 flex-1'>
                                    <span className='block truncate text-sm font-semibold dark:text-white'>
                                        {entry.song.title || "Unknown Title"}
                                    </span>
                                    <span className='text-fg-muted block truncate text-xs'>
                                        {entry.song.uploader || "Unknown Artist"}
                                    </span>
                                </span>
                                <span className='bg-brand-100 text-primary-hover dark:bg-brand-950 dark:text-brand-400 shrink-0 rounded-full px-2 py-0.5 text-xs font-medium'>
                                    {entry.count}
                                </span>
                            </button>
                        ))}
                    </div>
                    <Pagination
                        page={safePage}
                        totalPages={totalPages}
                        onPageChange={setPage}
                        className='border-ink-100 mt-0 border-t px-3 py-2.5 dark:border-white/10'
                    />
                </div>
            )}
        </section>
    )
}
