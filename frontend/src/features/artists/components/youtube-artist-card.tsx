import { formatCount } from "@/shared/lib/format"
import type { YouTubeArtist } from "@/features/artists/types"
import { Check, Loader2, Play, Youtube } from "lucide-react"

interface YouTubeArtistCardProps {
    artist: YouTubeArtist
    isImporting?: boolean
    onOpen: (artist: YouTubeArtist) => void
}

export function YouTubeArtistCard({ artist, isImporting, onOpen }: YouTubeArtistCardProps) {
    return (
        <div className='group border-line bg-surface hover:border-brand-300 relative cursor-pointer rounded-xl border p-3 text-center shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg'>
            <div className='relative mx-auto aspect-square w-full max-w-40 overflow-hidden rounded-full'>
                {artist.thumbnail ? (
                    <img
                        src={artist.thumbnail}
                        alt={artist.name}
                        loading='lazy'
                        decoding='async'
                        referrerPolicy='no-referrer'
                        className='h-full w-full object-cover'
                    />
                ) : (
                    <div className='from-brand-400 to-primary-hover flex h-full w-full items-center justify-center bg-gradient-to-br'>
                        <span className='text-4xl font-bold text-white'>
                            {artist.name.charAt(0).toUpperCase()}
                        </span>
                    </div>
                )}
                <div className='absolute inset-0 bg-black/0 transition-colors group-hover:bg-black/20' />
                <span
                    className='bg-primary-hover absolute top-1 right-1 flex h-6 w-6 items-center justify-center rounded-full shadow-md'
                    title='YouTube artist'
                >
                    <Youtube className='h-3.5 w-3.5 text-white' />
                </span>
            </div>

            <h3 className='mt-2 truncate text-sm font-semibold capitalize dark:text-white'>
                {artist.name}
            </h3>
            <p className='text-fg-muted mt-0.5 text-xs'>
                {artist.subscribers != null
                    ? `${formatCount(artist.subscribers)} subscribers`
                    : "YouTube artist"}
            </p>

            <span
                className={`mt-2 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${
                    artist.is_in_library
                        ? "bg-emerald-100 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400"
                        : "bg-brand-100 text-primary-hover dark:bg-brand-950 dark:text-brand-400"
                }`}
            >
                {isImporting ? (
                    <Loader2 className='h-3 w-3 animate-spin' />
                ) : artist.is_in_library ? (
                    <Check className='h-3 w-3' />
                ) : (
                    <Play className='h-3 w-3 fill-current' />
                )}
                {isImporting
                    ? "Importing..."
                    : artist.is_in_library
                      ? "In library"
                      : "Import artist"}
            </span>
            <button
                type='button'
                onClick={() => onOpen(artist)}
                aria-label={artist.is_in_library ? `Open ${artist.name}` : `Import ${artist.name}`}
                className='focus-visible:ring-ring absolute inset-0 z-[1] cursor-pointer rounded-xl focus-visible:ring-2 focus-visible:outline-none'
            />
        </div>
    )
}
