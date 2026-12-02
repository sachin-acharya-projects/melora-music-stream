import { RecentlyPlayedCard } from "@/components/recently-played-card/recently-played-card"
import { usePlayerStore } from "@/hooks/usePlayer"
import { useRecentlyPlayed } from "@/hooks/useHistory"
import { useTitle } from "@/hooks/useTitle"
import { type ArtistSong, type HistoryItem, type Song } from "@/types"
import { ChevronLeft, ChevronRight, Clock, Loader2 } from "lucide-react"
import { useState } from "react"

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
    const [cursor, setCursor] = useState<string | null>(null)
    const [history, setHistory] = useState<(string | null)[]>([])
    const setPlaylist = usePlayerStore((s) => s.setPlaylist)

    const { data, isLoading } = useRecentlyPlayed({ size: ITEMS_PER_PAGE, cursor })
    const items = data?.items ?? []
    const total = data?.total ?? 0

    const handlePlay = (index: number) => {
        const songs = items.map(toSong).filter((s): s is Song => s !== null)
        if (songs.length > 0) {
            setPlaylist(songs, index, "recently-played")
        }
    }

    const goNext = () => {
        if (!data?.next_page) return
        setHistory((h) => [...h, cursor])
        setCursor(data.next_page)
    }

    const goPrev = () => {
        if (history.length === 0) return
        const prev = history[history.length - 1]
        setHistory((h) => h.slice(0, -1))
        setCursor(prev)
    }

    const hasPrev = history.length > 0
    const hasNext = Boolean(data?.next_page)

    return (
        <div className='max-w-content mx-auto w-full px-4 pt-4 pb-40'>
            <div className='mb-8'>
                <h1 className='text-foreground text-3xl font-bold'>
                    Recently played <span className='text-primary'>by you</span>
                </h1>
                <p className='text-muted-foreground mt-1 text-sm'>
                    {total} unique {total === 1 ? "song" : "songs"} you've listened to
                </p>
            </div>

            {isLoading && items.length === 0 ? (
                <div className='flex justify-center pt-20'>
                    <Loader2 className='text-primary h-12 w-12 animate-spin' aria-hidden />
                </div>
            ) : items.length === 0 ? (
                <div className='flex flex-col items-center gap-4 py-16 text-center'>
                    <span className='bg-primary-soft text-primary flex h-20 w-20 items-center justify-center rounded-full'>
                        <Clock className='h-9 w-9' aria-hidden />
                    </span>
                    <h2 className='text-foreground text-lg font-semibold'>Nothing played yet</h2>
                    <p className='text-muted-foreground text-sm'>
                        Songs you listen to will show up here.
                    </p>
                </div>
            ) : (
                <div className='grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5'>
                    {items.map((item, index) => {
                        const song = toSong(item)
                        if (!song) return null
                        return (
                            <RecentlyPlayedCard
                                key={item.id}
                                song={song as ArtistSong}
                                onClick={() => handlePlay(index)}
                                className='w-full'
                            />
                        )
                    })}
                </div>
            )}

            {(hasPrev || hasNext) && (
                <div className='mt-8 flex items-center justify-center gap-4'>
                    <button
                        type='button'
                        onClick={goPrev}
                        disabled={!hasPrev}
                        className='border-border bg-card text-foreground hover:border-primary/40 flex h-10 w-10 cursor-pointer items-center justify-center rounded-md border shadow-sm transition-colors duration-[150ms] disabled:cursor-not-allowed disabled:opacity-50'
                        aria-label='Previous page'
                    >
                        <ChevronLeft className='h-5 w-5' aria-hidden />
                    </button>
                    <span className='text-muted-foreground text-sm font-medium'>
                        {items.length} of {total}
                    </span>
                    <button
                        type='button'
                        onClick={goNext}
                        disabled={!hasNext}
                        className='border-border bg-card text-foreground hover:border-primary/40 flex h-10 w-10 cursor-pointer items-center justify-center rounded-md border shadow-sm transition-colors duration-[150ms] disabled:cursor-not-allowed disabled:opacity-50'
                        aria-label='Next page'
                    >
                        <ChevronRight className='h-5 w-5' aria-hidden />
                    </button>
                </div>
            )}
        </div>
    )
}
