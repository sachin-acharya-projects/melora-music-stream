import { SearchRow } from "@/features/search/components/search-results/search-row"
import type { SearchAlbumItem } from "@/features/search/types"
import { ImageWithFallback } from "@/shared/ui/image-with-fallback"
import { ArrowUpRight, Disc3, Heart, Loader2, Play } from "lucide-react"
import { Link } from "react-router-dom"


export function AlbumResults({
    albums,
    playingKey,
    favoritedIds,
    onPlayCollection,
    onToggleFavorite,
}: {
    albums: SearchAlbumItem[]
    playingKey: string | null
    favoritedIds: Set<string>
    onPlayCollection: (key: string, playlistId: string | null) => void
    onToggleFavorite: (album: SearchAlbumItem) => void
}) {
    return (

            <SearchRow title='Albums' icon={Disc3}>
                {albums.map((album) => {
                    const browseId = album.id ?? album.title ?? ""
                    const isFav = browseId ? favoritedIds.has(browseId) : false
                    return (
                        <div
                            key={album.id ?? album.title}
                            className='relative w-40 shrink-0'
                        >
                            <button
                                type='button'
                                onClick={() =>
                                    onPlayCollection(
                                        album.audio_playlist_id ?? album.id ?? album.title,
                                        album.audio_playlist_id ?? album.id,
                                    )
                                }
                                className='group flex w-full cursor-pointer flex-col gap-2 text-left'
                                title={`Play ${album.title}`}
                            >
                                <span className='relative block aspect-square w-full overflow-hidden rounded-lg'>
                                    <ImageWithFallback src={album.thumbnail} alt={album.title} className='h-full w-full' fallback={<Disc3 className='h-8 w-8 text-gray-400' />} />
                                    <span className='absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-hover:opacity-100 max-md:opacity-100'>
                                        {playingKey === (album.id ?? album.title) ? (
                                            <Loader2 className='h-6 w-6 animate-spin text-white' />
                                        ) : (
                                            <Play className='h-6 w-6 translate-x-0.5 fill-current text-white' />
                                        )}
                                    </span>
                                </span>
                                <span className='line-clamp-1 text-sm font-semibold dark:text-white'>
                                    {album.title}
                                </span>
                                <span className='line-clamp-1 text-xs text-gray-500 dark:text-gray-400'>
                                    {(album.artists ?? []).join(", ")}
                                    {album.year ? ` · ${album.year}` : ""}
                                </span>
                            </button>
                            <div className='absolute top-2 right-2 flex gap-1.5'>
                                <button
                                    type='button'
                                    onClick={() => onToggleFavorite(album)}
                                    className='flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-black/50 text-white transition-colors hover:bg-black/70'
                                    title={isFav ? "Remove from My Albums" : "Add to My Albums"}
                                >
                                    <Heart
                                        className={`h-4 w-4 ${isFav ? "fill-current text-red-500" : ""}`}
                                    />
                                </button>
                                <Link
                                    to={`/albums/${encodeURIComponent(browseId)}`}
                                    className='flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-black/50 text-white transition-colors hover:bg-black/70'
                                    title='View album'
                                >
                                    <ArrowUpRight className='h-4 w-4' />
                                </Link>
                            </div>
                        </div>
                    )
                })}
            </SearchRow>
    )
}
