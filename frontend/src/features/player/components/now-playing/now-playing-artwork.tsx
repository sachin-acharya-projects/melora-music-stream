import { ShortcutHelp } from "@/features/player/components/shortcut-help"
import type { PlaylistItem } from "@/features/player/types"
import { cn } from "@/shared/lib/cn"
import { slugify } from "@/shared/lib/format"
import { SongThumb } from "@/shared/ui/song-thumb"
import { Link } from "react-router-dom"

export function NowPlayingArtwork({ song, isPlaying }: { song: PlaylistItem; isPlaying: boolean }) {
    return (
        <>
            <div
                className={cn(
                    "dark:shadow-brand-900/10 relative aspect-square w-full overflow-hidden rounded-3xl shadow-2xl",
                    isPlaying && "ring-primary/25 ring-4",
                )}
            >
                <SongThumb song={song} />
                {isPlaying && (
                    <div className='pointer-events-none absolute inset-0 flex items-end justify-center bg-gradient-to-t from-black/60 via-black/0 to-black/0 pb-10'>
                        <div className='flex h-10 items-end gap-1.5' aria-hidden>
                            <div className='animate-music-bar-1 bg-brand-400 w-1.5 rounded-full' />
                            <div className='animate-music-bar-2 bg-brand-400 w-1.5 rounded-full' />
                            <div className='animate-music-bar-3 bg-brand-400 w-1.5 rounded-full' />
                        </div>
                    </div>
                )}
            </div>

            <div className='flex items-start justify-between gap-4'>
                <div className='min-w-0'>
                    <h1 className='truncate text-2xl font-bold dark:text-white'>{song.title}</h1>
                    <Link
                        to={`/artists/${slugify(song.uploader)}`}
                        className='text-fg-muted hover:text-primary block max-w-full truncate text-lg transition-colors'
                        title={`View ${song.uploader}`}
                    >
                        {song.uploader}
                    </Link>
                </div>
                <div className='flex shrink-0 items-center gap-2'>
                    <ShortcutHelp />
                </div>
            </div>
        </>
    )
}
