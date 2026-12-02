import { ImageWithFallback } from "@/shared/ui/image-with-fallback"
import { useDiscover } from "@/features/discover/hooks/use-discover"
import { usePlayerStore } from "@/features/player"
import { useTitle } from "@/shared/hooks/use-title"
import { EmptyState } from "@/shared/ui/empty-state"
import { QueryState } from "@/shared/ui/query-state"
import { Spinner } from "@/shared/ui/spinner"
import { Music2, Play } from "lucide-react"
import { Link } from "react-router-dom"

export default function NewReleases() {
    useTitle("New Releases")
    const discoverQuery = useDiscover()
    const { data } = discoverQuery
    const setPlaylist = usePlayerStore((state) => state.setPlaylist)
    const albums = data?.new_releases ?? []

    const playAlbum = (index: number) => {
        const songs = albums[index]?.songs ?? []
        if (songs.length > 0) {
            setPlaylist(
                songs.map((song) => ({ ...song, created_at: song.created_at ?? "" })),
                0,
                "discover",
            )
        }
    }

    return (
        <div className='pb-page-end mx-auto w-full max-w-none px-4 pt-4'>
            <div className='mb-8'>
                <div className='flex items-center gap-3'>
                    <span aria-hidden='true' className='bg-primary h-9 w-1 shrink-0 rounded-full' />
                    <div>
                        <h1 className='text-fg text-3xl font-bold tracking-tight'>
                            New <span className='text-primary'>Releases</span>
                        </h1>
                        <p className='text-fg-muted mt-1 text-sm'>
                            Fresh albums and music worth discovering
                        </p>
                    </div>
                </div>
            </div>

            <QueryState
                query={discoverQuery}
                loading={
                    <div className='flex justify-center py-16'>
                        <Spinner size='lg' />
                    </div>
                }
                errorTitle="Couldn't load new releases"
                isEmpty={albums.length === 0}
                empty={
                    <EmptyState
                        icon={Music2}
                        className='py-16'
                        title='Nothing new yet'
                        description='No new releases are available right now.'
                    />
                }
            >
                <div className='grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7'>
                    {albums.map((album, index) => (
                        <article
                            key={album.browse_id ?? album.audio_playlist_id ?? album.title}
                            className='group min-w-0'
                        >
                            <div className='relative mb-2 aspect-square overflow-hidden rounded-xl'>
                                <ImageWithFallback
                                    src={album.thumbnail}
                                    alt={album.title}
                                    className='h-full w-full transition-transform duration-300 group-hover:scale-105'
                                />
                                <button
                                    type='button'
                                    onClick={() => playAlbum(index)}
                                    disabled={!album.songs.length}
                                    aria-label={`Play ${album.title}`}
                                    className='bg-primary absolute right-3 bottom-3 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-white opacity-0 shadow-lg transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 focus-visible:opacity-100 disabled:hidden max-md:opacity-100'
                                >
                                    <Play className='h-5 w-5 fill-current' />
                                </button>
                            </div>
                            <div className='min-w-0'>
                                {album.browse_id ? (
                                    <Link
                                        to={`/albums/${encodeURIComponent(album.browse_id)}`}
                                        className='text-fg hover:text-primary line-clamp-2 text-sm font-semibold'
                                    >
                                        {album.title}
                                    </Link>
                                ) : (
                                    <button
                                        type='button'
                                        onClick={() => playAlbum(index)}
                                        className='text-fg hover:text-primary line-clamp-2 text-left text-sm font-semibold'
                                    >
                                        {album.title}
                                    </button>
                                )}
                                <p className='text-fg-muted mt-1 line-clamp-1 text-xs'>
                                    {album.artists.join(", ") || "Unknown artist"}
                                </p>
                            </div>
                        </article>
                    ))}
                </div>
            </QueryState>
        </div>
    )
}
