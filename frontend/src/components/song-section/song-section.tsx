import { RecentlyPlayedCard } from "@/components/recently-played-card/recently-played-card"
import { useDragScroll } from "@/hooks/useDragScroll"
import { type ArtistSong } from "@/types"
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react"
import { Link } from "react-router-dom"

interface SongSectionProps {
    title: string
    subtitle?: string
    songs: ArtistSong[]
    isLoading?: boolean
    onPlay: (songs: ArtistSong[], index: number) => void
    viewAllHref?: string
}

export function SongSection({
    title,
    subtitle,
    songs,
    isLoading,
    onPlay,
    viewAllHref,
}: SongSectionProps) {
    const { ref: scrollRef, isDragging, handlers } = useDragScroll<HTMLDivElement>()

    if (!isLoading && songs.length === 0) return null

    const scrollBy = (dir: 1 | -1) => {
        scrollRef.current?.scrollBy({ left: dir * 300, behavior: "smooth" })
    }

    return (
        <section className='mb-10'>
            <div className='mb-4 flex items-center justify-between'>
                <div>
                    <h2 className='text-foreground text-lg font-bold'>{title}</h2>
                    {subtitle && <p className='text-muted-foreground mt-0.5 text-xs'>{subtitle}</p>}
                </div>
                <div className='flex items-center gap-4'>
                    {viewAllHref && (
                        <Link
                            to={viewAllHref}
                            className='text-primary hover:text-primary-hover flex h-8 cursor-pointer items-center text-sm leading-none font-medium transition-colors duration-[150ms]'
                        >
                            View All
                        </Link>
                    )}
                    <div className='flex items-center gap-2'>
                        <button
                            type='button'
                            onClick={() => scrollBy(-1)}
                            aria-label={`Scroll ${title} left`}
                            className='border-border bg-card text-foreground hover:bg-surface-2 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border transition-colors duration-[150ms]'
                        >
                            <ChevronLeft className='h-4 w-4' aria-hidden />
                        </button>
                        <button
                            type='button'
                            onClick={() => scrollBy(1)}
                            aria-label={`Scroll ${title} right`}
                            className='border-border bg-card text-foreground hover:bg-surface-2 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border transition-colors duration-[150ms]'
                        >
                            <ChevronRight className='h-4 w-4' aria-hidden />
                        </button>
                    </div>
                </div>
            </div>

            {isLoading ? (
                <div className='flex justify-center py-10'>
                    <Loader2 className='text-primary h-8 w-8 animate-spin' aria-hidden />
                </div>
            ) : (
                <div
                    ref={scrollRef}
                    {...handlers}
                    className={`flex gap-5 overflow-x-auto px-1 py-2 ${
                        isDragging ? "cursor-grabbing select-none" : "cursor-grab"
                    }`}
                    style={{ scrollbarWidth: "none" }}
                >
                    {songs.map((song, index) => (
                        <div key={song.id} className='w-40 shrink-0'>
                            <RecentlyPlayedCard
                                song={song}
                                onClick={() => onPlay(songs, index)}
                                className='w-full'
                            />
                        </div>
                    ))}
                </div>
            )}
        </section>
    )
}
