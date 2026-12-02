import { SearchRow } from "@/features/search/components/search-results/search-row"
import type { SearchArtistItem } from "@/features/search/types"
import { ImageWithFallback } from "@/shared/ui/image-with-fallback"
import { Loader2, Mic2, Play, UserRound } from "lucide-react"


export function ArtistResults({
    artists,
    playingKey,
    onPlayArtist,
}: {
    artists: SearchArtistItem[]
    playingKey: string | null
    onPlayArtist: (key: string, name: string) => void
}) {
    return (

            <SearchRow title='Artists' icon={UserRound}>
                {artists.map((artist) => (
                    <div key={artist.id ?? artist.name} className='w-36 shrink-0'>
                        <button
                            type='button'
                            onClick={() => onPlayArtist(artist.name, artist.name)}
                            className='group flex w-full cursor-pointer flex-col items-center gap-2'
                            title={`Play ${artist.name}`}
                        >
                            <span className='relative block overflow-hidden rounded-full'>
                                {artist.thumbnail ? (
                                    <ImageWithFallback
                                        src={artist.thumbnail}
                                        alt={artist.name}
                                        className='h-28 w-28'
                                        fallback={<Mic2 className='h-8 w-8 text-gray-400' />}
                                    />
                                ) : (
                                    <span className='flex h-28 w-28 items-center justify-center bg-gray-100 dark:bg-white/10'>
                                        <Mic2 className='h-8 w-8 text-gray-400' />
                                    </span>
                                )}
                                <span className='absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-hover:opacity-100 max-md:opacity-100'>
                                    {playingKey === artist.name ? (
                                        <Loader2 className='h-6 w-6 animate-spin text-white' />
                                    ) : (
                                        <Play className='h-6 w-6 translate-x-0.5 fill-current text-white' />
                                    )}
                                </span>
                            </span>
                            <span className='line-clamp-2 w-full text-center text-sm font-semibold dark:text-white'>
                                {artist.name}
                            </span>
                        </button>
                    </div>
                ))}
            </SearchRow>
    )
}
