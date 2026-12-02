import { formatCount } from "@/lib/utils"
import { type YouTubeArtist } from "@/types"
import { Check, Loader2, Play, Youtube } from "lucide-react"

interface YouTubeArtistCardProps {
    artist: YouTubeArtist
    isImporting?: boolean
    onOpen: (artist: YouTubeArtist) => void
}

export function YouTubeArtistCard({ artist, isImporting, onOpen }: YouTubeArtistCardProps) {
    return (
        <div
            onClick={() => onOpen(artist)}
            className='bg-card border-border hover:border-primary/40 group relative cursor-pointer rounded-lg border p-4 text-center transition-[transform,box-shadow,border-color] duration-[150ms] ease-out hover:-translate-y-1 hover:shadow-lg'
        >
            <div className='relative mx-auto aspect-square w-full overflow-hidden rounded-full'>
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
                    <div className='bg-primary-soft text-primary flex h-full w-full items-center justify-center'>
                        <span className='text-4xl font-bold'>
                            {artist.name.charAt(0).toUpperCase()}
                        </span>
                    </div>
                )}
                <div className='absolute inset-0 bg-black/0 transition-colors group-hover:bg-black/20' />
                <span
                    className='bg-primary text-primary-foreground absolute top-1 right-1 flex h-6 w-6 items-center justify-center rounded-full shadow-md'
                    aria-label='YouTube artist'
                >
                    <Youtube className='h-3.5 w-3.5' aria-hidden />
                </span>
            </div>

            <h3 className='text-foreground mt-3 truncate text-sm font-semibold capitalize'>
                {artist.name}
            </h3>
            <p className='text-muted-foreground mt-0.5 text-xs'>
                {artist.subscribers != null
                    ? `${formatCount(artist.subscribers)} subscribers`
                    : "YouTube artist"}
            </p>

            <span
                className={`mt-2.5 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
                    artist.is_in_library
                        ? "bg-surface-3 text-muted-foreground"
                        : "bg-primary-soft text-primary"
                }`}
            >
                {isImporting ? (
                    <Loader2 className='h-3 w-3 animate-spin' aria-hidden />
                ) : artist.is_in_library ? (
                    <Check className='h-3 w-3' aria-hidden />
                ) : (
                    <Play className='h-3 w-3 fill-current' aria-hidden />
                )}
                {isImporting ? "Importing..." : artist.is_in_library ? "In library" : "View artist"}
            </span>
        </div>
    )
}
