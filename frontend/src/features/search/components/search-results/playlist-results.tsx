import { SearchRow } from "@/features/search/components/search-results/search-row"
import type { SearchPlaylistItem } from "@/features/search/types"
import { ImageWithFallback } from "@/shared/ui/image-with-fallback"
import { Library, ListMusic, Loader2, Play } from "lucide-react"


export function PlaylistResults({
    playlists,
    playingKey,
    onPlayCollection,
}: {
    playlists: SearchPlaylistItem[]
    playingKey: string | null
    onPlayCollection: (key: string, playlistId: string | null) => void
}) {
    return (

            <SearchRow title='Playlists' icon={Library}>
                {playlists.map((playlist) => (
                    <div key={playlist.id ?? playlist.title} className='w-40 shrink-0'>
                        <button
                            type='button'
                            onClick={() =>
                                onPlayCollection(
                                    playlist.id ?? playlist.title,
                                    playlist.id,
                                )
                            }
                            className='group flex w-full cursor-pointer flex-col gap-2 text-left'
                            title={`Play ${playlist.title}`}
                        >
                            <span className='relative block aspect-square w-full overflow-hidden rounded-lg'>
                                <ImageWithFallback src={playlist.thumbnail} alt={playlist.title} className='h-full w-full' fallback={<ListMusic className='h-8 w-8 text-gray-400' />} />
                                <span className='absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-hover:opacity-100 max-md:opacity-100'>
                                    {playingKey === (playlist.id ?? playlist.title) ? (
                                        <Loader2 className='h-6 w-6 animate-spin text-white' />
                                    ) : (
                                        <Play className='h-6 w-6 translate-x-0.5 fill-current text-white' />
                                    )}
                                </span>
                            </span>
                            <span className='line-clamp-1 text-sm font-semibold dark:text-white'>
                                {playlist.title}
                            </span>
                            <span className='text-xs text-gray-500 dark:text-gray-400'>
                                {playlist.song_count ?? ""}
                                {playlist.song_count ? " songs" : ""}
                            </span>
                        </button>
                    </div>
                ))}
            </SearchRow>
    )
}
