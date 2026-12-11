import { Clock } from "lucide-react"
import { useState } from "react"

import type { HistoryItem } from "@/features/history"
import { useRecentlyPlayed } from "@/features/history"
import { usePlayerStore } from "@/features/player"
import { useTitle } from "@/shared/hooks/use-title"
import type { ArtistSong, Song } from "@/shared/types"
import { EmptyState } from "@/shared/ui/empty-state"
import { Pagination } from "@/shared/ui/pagination"
import { QueryState } from "@/shared/ui/query-state"
import { SongCard } from "@/shared/ui/song-card"

const ITEMS_PER_PAGE = 50

const toSong = (item: HistoryItem): Song | null =>
    item.song
        ? {
              id: item.song.id,
              title: item.song.title ?? "",
              uploader: item.song.uploader ?? "",
              thumbnail: item.song.thumbnail ?? "",
              duration: item.song.duration ?? 0,
              created_at: item.played_at ?? "",
          }
        : null

export default function RecentlyPlayed() {
    useTitle("Recently played")
    const [page, setPage] = useState(1)
    const setPlaylist = usePlayerStore((s) => s.setPlaylist)

    const recentQuery = useRecentlyPlayed({ page, page_size: ITEMS_PER_PAGE })
    const { data } = recentQuery
    const items = data?.items ?? []
    const playable = items.flatMap((item) => {
        const song = toSong(item)
        return song ? [{ item, song }] : []
    })
    const total = data?.total ?? 0
    const totalPages = Math.max(1, Math.ceil(total / ITEMS_PER_PAGE))

    const handlePlay = (index: number) => {
        const songs = playable.map(({ song }) => song)
        if (songs.length > 0) {
            setPlaylist(songs, index, "recently-played")
        }
    }

    return (
        <div className='mx-auto w-full max-w-375 px-4 pt-4 pb-40'>
            <div className='mb-8'>
                <h1 className='text-3xl font-bold dark:text-white'>
                    Recently played <span className='text-primary'>by you</span>
                </h1>
                <p className='text-fg-muted mt-1 text-sm'>
                    {total} unique {total === 1 ? "song" : "songs"} you've listened to
                </p>
            </div>

            <QueryState
                query={{
                    isLoading: recentQuery.isLoading && items.length === 0,
                    isError: recentQuery.isError,
                    refetch: recentQuery.refetch,
                }}
                isEmpty={items.length === 0}
                empty={
                    <EmptyState
                        icon={Clock}
                        className='py-16'
                        title='Nothing played yet'
                        description='Songs you listen to will show up here.'
                    />
                }
            >
                <div className='grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5'>
                    {playable.map(({ item, song }, index) => (
                        <SongCard
                            key={item.id}
                            song={song as ArtistSong}
                            onClick={() => handlePlay(index)}
                            className='w-full'
                        />
                    ))}
                </div>
            </QueryState>

            <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
        </div>
    )
}
