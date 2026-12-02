import { formatDuration } from "@/shared/lib/format"
import type { Song } from "@/shared/types"
import { Music2 } from "lucide-react"

export function SharedSongItem({ song, position }: { song: Song; position: number }) {
    return (
        <li className='flex items-center gap-3 rounded-xl px-3 py-2 transition-colors hover:bg-black/5 dark:hover:bg-white/5'>
            <span className='text-ink-400 dark:text-ink-500 w-6 shrink-0 text-center text-sm'>
                {position}
            </span>
            {song.thumbnail ? (
                <img
                    src={song.thumbnail}
                    alt={song.title || song.id}
                    loading='lazy'
                    decoding='async'
                    referrerPolicy='no-referrer'
                    className='h-12 w-12 shrink-0 rounded-lg object-cover'
                />
            ) : (
                <div className='bg-ink-200 flex h-12 w-12 shrink-0 items-center justify-center rounded-lg dark:bg-white/10'>
                    <Music2 className='text-ink-400 dark:text-ink-500 h-5 w-5' />
                </div>
            )}
            <div className='min-w-0 flex-1'>
                <p className='text-ink-900 truncate text-sm font-medium dark:text-white'>
                    {song.title || "Untitled"}
                </p>
                {song.uploader && <p className='text-fg-muted truncate text-xs'>{song.uploader}</p>}
            </div>
            <span className='text-ink-400 dark:text-ink-500 shrink-0 text-xs'>
                {formatDuration(song.duration)}
            </span>
        </li>
    )
}
