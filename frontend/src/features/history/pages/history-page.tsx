import { History as HistoryIcon } from "lucide-react"
import { useMemo, useState } from "react"
import { toast } from "react-toastify"

import { HistoryDayGroup } from "@/features/history/components/history-day-group"
import { useHistory } from "@/features/history/hooks/use-history"
import { groupHistoryByDay, historyItemToSong } from "@/features/history/lib/history-format"
import type { HistoryItem } from "@/features/history/types"
import { usePlayerStore } from "@/features/player"
import { useTitle } from "@/shared/hooks/use-title"
import { downloadSong } from "@/shared/lib/download"
import { MESSAGES } from "@/shared/lib/messages"
import type { Song } from "@/shared/types"
import { Container } from "@/shared/ui/container"
import { EmptyState } from "@/shared/ui/empty-state"
import { Pagination } from "@/shared/ui/pagination"
import { QueryState } from "@/shared/ui/query-state"

const ITEMS_PER_PAGE = 20

export default function HistoryPage() {
    useTitle("Listening History")
    const [page, setPage] = useState(1)
    const [filter, setFilter] = useState("")
    const setPlaylist = usePlayerStore((s) => s.setPlaylist)
    const addToNowPlaying = usePlayerStore((s) => s.addToQueue)

    const historyQuery = useHistory({ page, page_size: ITEMS_PER_PAGE })
    const items = useMemo(() => historyQuery.data?.items ?? [], [historyQuery.data?.items])
    const totalPages = Math.max(1, Math.ceil((historyQuery.data?.total ?? 0) / ITEMS_PER_PAGE))
    const grouped = useMemo(() => groupHistoryByDay(items, filter), [items, filter])

    const handlePlay = (item: HistoryItem) => {
        const songs = items.map(historyItemToSong).filter((s): s is Song => s !== null)
        if (songs.length > 0) setPlaylist(songs, items.indexOf(item), "history")
    }

    const handleAddToQueue = (song: Song) => {
        addToNowPlaying(song)
        toast.success(MESSAGES.QUEUE_ADDED)
    }

    return (
        <Container>
            <div className='mb-8 flex flex-wrap items-end justify-between gap-4'>
                <div className='flex items-center gap-3'>
                    <span aria-hidden='true' className='bg-primary h-9 w-1 shrink-0 rounded-full' />
                    <div>
                        <h1 className='text-3xl font-bold tracking-tight dark:text-white'>
                            Listening <span className='text-primary'>History</span>
                        </h1>
                        <p className='text-fg-muted mt-1 text-sm'>
                            Every song you've listened to, in one place
                        </p>
                    </div>
                </div>
                <div className='relative'>
                    <input
                        type='text'
                        aria-label='Search history'
                        value={filter}
                        onChange={(e) => {
                            setFilter(e.target.value)
                            setPage(1)
                        }}
                        placeholder='Search history...'
                        className='bg-surface focus:border-primary h-11 w-56 rounded-xl border px-4 text-sm shadow-sm transition-all focus:outline-none dark:border-white/10 dark:text-white'
                    />
                </div>
            </div>

            <QueryState
                query={{
                    isLoading: historyQuery.isLoading && items.length === 0,
                    isError: historyQuery.isError,
                    refetch: historyQuery.refetch,
                }}
                isEmpty={items.length === 0}
                empty={
                    <EmptyState
                        icon={HistoryIcon}
                        title='No history yet'
                        description='Songs you play will show up here automatically.'
                    />
                }
            >
                {grouped.length === 0 ? (
                    <p className='text-ink-400 py-12 text-center text-sm'>
                        Nothing matched "{filter}".
                    </p>
                ) : (
                    <div className='flex flex-col gap-6'>
                        {grouped.map(([day, dayItems]) => (
                            <HistoryDayGroup
                                key={day}
                                day={day}
                                items={dayItems}
                                onPlay={handlePlay}
                                onAddToQueue={handleAddToQueue}
                                onDownload={(id) => void downloadSong(id)}
                            />
                        ))}
                    </div>
                )}
                <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
            </QueryState>
        </Container>
    )
}
