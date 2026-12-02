import { useDragScroll } from "@/shared/hooks/use-drag-scroll"
import type { ArtistSong } from "@/shared/types"
import { SongCard } from "@/shared/ui/song-card"
import { ChevronLeft, ChevronRight, Clock } from "lucide-react"
import { Link } from "react-router-dom"

interface ArtistRecentlyPlayedRailProps {
    slug: string
    songs: ArtistSong[]
    onPlay: (songs: ArtistSong[], index: number) => void
}

const SCROLL_BUTTON =
    "flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border bg-surface shadow-sm transition-colors hover:border-brand-200 dark:border-white/10 dark:text-white"

export function ArtistRecentlyPlayedRail({ slug, songs, onPlay }: ArtistRecentlyPlayedRailProps) {
    const { ref, isDragging, handlers } = useDragScroll<HTMLDivElement>()
    const scroll = (dir: 1 | -1) => ref.current?.scrollBy({ left: dir * 300, behavior: "smooth" })

    return (
        <section className='mb-10'>
            <div className='mb-4 flex items-center justify-between'>
                <div className='flex items-center gap-2'>
                    <Clock className='text-primary h-4 w-4' />
                    <h2 className='text-lg font-bold dark:text-white'>Recently played by you</h2>
                </div>
                <div className='flex items-center gap-4'>
                    <Link
                        to={`/artists/${slug}/recently-played`}
                        className='text-primary-hover hover:text-primary-active dark:text-brand-400 flex h-8 cursor-pointer items-center text-sm leading-none font-medium transition-colors'
                    >
                        View All
                    </Link>
                    <div className='flex items-center gap-2'>
                        <button
                            type='button'
                            onClick={() => scroll(-1)}
                            className={SCROLL_BUTTON}
                            title='Scroll left'
                            aria-label='Scroll left'
                        >
                            <ChevronLeft className='h-4 w-4' />
                        </button>
                        <button
                            type='button'
                            onClick={() => scroll(1)}
                            className={SCROLL_BUTTON}
                            title='Scroll right'
                            aria-label='Scroll right'
                        >
                            <ChevronRight className='h-4 w-4' />
                        </button>
                    </div>
                </div>
            </div>
            <div
                ref={ref}
                {...handlers}
                className={`flex gap-5 overflow-x-auto px-1 py-2 ${
                    isDragging ? "cursor-grabbing select-none" : "cursor-grab"
                }`}
                style={{ scrollbarWidth: "none" }}
            >
                {songs.map((song, index) => (
                    <SongCard key={song.id} song={song} onClick={() => onPlay(songs, index)} />
                ))}
            </div>
        </section>
    )
}
