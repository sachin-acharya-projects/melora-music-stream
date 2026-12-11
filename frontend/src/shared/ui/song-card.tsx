import { Play } from "lucide-react"

import { cn } from "@/shared/lib/cn"
import { formatDuration } from "@/shared/lib/format"
import type { ArtistSong } from "@/shared/types"
import { SongThumb } from "@/shared/ui/song-thumb"

interface SongCardProps {
    song: ArtistSong
    onClick: () => void
    className?: string
}

export function SongCard({ song, onClick, className }: SongCardProps) {
    return (
        <button
            type='button'
            onClick={onClick}
            aria-label={`Play ${song.title || "Unknown Title"} by ${song.uploader || "Unknown Artist"}`}
            className={cn(
                "group focus-visible:ring-ring border-line bg-surface hover:border-brand-300 block w-40 shrink-0 cursor-pointer overflow-hidden rounded-xl border text-left transition-all focus-visible:ring-2 focus-visible:outline-none",
                className,
            )}
        >
            <div className='relative aspect-video w-full overflow-hidden'>
                <SongThumb song={song} />
                <div className='absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-hover:opacity-100 max-md:opacity-100'>
                    <span className='bg-primary-hover flex size-9 items-center justify-center rounded-full text-white shadow-lg'>
                        <Play className='size-4 translate-x-0.5 fill-current' />
                    </span>
                </div>
                <span className='absolute right-2 bottom-2 rounded-sm bg-black/80 px-1.5 py-0.5 text-xs text-white'>
                    {formatDuration(song.duration)}
                </span>
            </div>
            <div className='p-2.5'>
                <h3 className='line-clamp-2 text-xs font-semibold dark:text-white'>
                    {song.title || "Unknown Title"}
                </h3>
                <p className='text-fg-muted mt-0.5 truncate text-xs'>
                    {song.uploader || "Unknown Artist"}
                </p>
            </div>
        </button>
    )
}
