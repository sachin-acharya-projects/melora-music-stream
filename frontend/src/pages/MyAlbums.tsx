import { Heart, Music2 } from "lucide-react"
import { Link } from "react-router-dom"
import { useAlbumFavorites, useUnfavoriteAlbum } from "@/hooks/useAlbums"

export default function MyAlbums() {
    const { data: favorites, isLoading } = useAlbumFavorites()
    const unfavoriteAlbum = useUnfavoriteAlbum()

    if (isLoading) {
        return <p className='text-muted-foreground p-6'>Loading your albums…</p>
    }

    if (!favorites || favorites.length === 0) {
        return (
            <div className='flex flex-col items-center gap-3 p-10 text-center'>
                <span className='bg-primary-soft flex h-16 w-16 items-center justify-center rounded-full'>
                    <Music2 className='text-primary h-8 w-8' aria-hidden />
                </span>
                <p className='text-muted-foreground'>
                    No albums yet. Favorite an album from search to keep it here.
                </p>
            </div>
        )
    }

    return (
        <div className='max-w-content mx-auto w-full px-4 pt-4 pb-40'>
            <h1 className='text-foreground mb-6 text-2xl font-bold'>My Albums</h1>
            <div className='grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6'>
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
                                        <span className='bg-primary-soft flex h-full w-full items-center justify-center'>
                                            <Music2 className='text-primary h-8 w-8' aria-hidden />
                                        </span>
                                    )}
                                </span>
                                <span className='text-foreground line-clamp-1 text-sm font-semibold'>
                                    {album.title}
                                </span>
                                <span className='text-muted-foreground line-clamp-1 text-xs'>
                                    {album.artist_name ?? ""}
                                    {album.year ? ` · ${album.year}` : ""}
                                </span>
                            </Link>
                            <button
                                type='button'
                                onClick={() => unfavoriteAlbum.mutate(album.browse_id)}
                                className='absolute top-2 right-2 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-black/50 text-white transition-colors hover:bg-black/70'
                                aria-label='Remove from My Albums'
                            >
                                <Heart className='text-primary h-4 w-4 fill-current' />
                            </button>
                        </div>
                    )
                })}
            </div>
        </div>
    )
}
