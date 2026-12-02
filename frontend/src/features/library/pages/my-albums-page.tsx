import { Heart, Music2 } from "lucide-react"
import { Link } from "react-router-dom"
import { useAlbumFavorites, useUnfavoriteAlbum } from "@/features/albums"
import { useTitle } from "@/shared/hooks/use-title"
import { QueryState } from "@/shared/ui/query-state"

export default function MyAlbums() {
    useTitle("My Albums")
    const favoritesQuery = useAlbumFavorites()
    const favorites = favoritesQuery.data
    const unfavoriteAlbum = useUnfavoriteAlbum()

    return (
        <div className='mx-auto w-full max-w-none px-4 pt-4 pb-40'>
            <div className='mb-6 flex items-center gap-3'>
                <span aria-hidden='true' className='bg-primary h-9 w-1 shrink-0 rounded-full' />
                <div>
                    <h1 className='text-3xl font-bold tracking-tight dark:text-white'>
                        My <span className='text-primary'>Albums</span>
                    </h1>
                    <p className='text-fg-muted mt-1 text-sm'>
                        Albums you have saved to your library
                    </p>
                </div>
            </div>

            <QueryState
                query={favoritesQuery}
                loading={<p className='text-fg-muted py-8 text-sm'>Loading your albums…</p>}
            >
                {!favorites || favorites.length === 0 ? (
                    <div className='flex flex-col items-center gap-3 py-16 text-center'>
                        <Music2 className='text-ink-400 h-10 w-10' />
                        <div className='flex flex-col gap-1'>
                            <p className='font-medium dark:text-white'>No albums yet</p>
                            <p className='text-fg-muted text-sm'>
                                Favorite an album from search to keep it here.
                            </p>
                        </div>
                    </div>
                ) : (
                    <div className='grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-7 2xl:grid-cols-8'>
                        {favorites.map(({ album }) => {
                            return (
                                <div key={album.id} className='group relative flex flex-col gap-2'>
                                    <Link
                                        to={`/albums/${encodeURIComponent(album.browse_id)}`}
                                        className='flex flex-col gap-2'
                                    >
                                        <span className='relative block aspect-square w-full overflow-hidden rounded-lg'>
                                            {album.thumbnail_url ? (
                                                <img
                                                    src={album.thumbnail_url}
                                                    alt={album.title}
                                                    loading='lazy'
                                                    decoding='async'
                                                    referrerPolicy='no-referrer'
                                                    className='h-full w-full object-cover'
                                                />
                                            ) : (
                                                <span className='bg-ink-100 flex h-full w-full items-center justify-center dark:bg-white/10'>
                                                    <Music2 className='text-ink-400 h-8 w-8' />
                                                </span>
                                            )}
                                        </span>
                                        <span className='line-clamp-1 text-sm font-semibold dark:text-white'>
                                            {album.title}
                                        </span>
                                        <span className='text-fg-muted line-clamp-1 text-xs'>
                                            {album.artist_name ?? ""}
                                            {album.year ? ` · ${album.year}` : ""}
                                        </span>
                                    </Link>
                                    <button
                                        type='button'
                                        onClick={() => unfavoriteAlbum.mutate(album.browse_id)}
                                        className='absolute top-2 right-2 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-black/50 text-white transition-colors hover:bg-black/70'
                                        title='Remove from My Albums'
                                        aria-label={`Remove ${album.title} from My Albums`}
                                    >
                                        <Heart className='text-primary h-4 w-4 fill-current' />
                                    </button>
                                </div>
                            )
                        })}
                    </div>
                )}
            </QueryState>
        </div>
    )
}
