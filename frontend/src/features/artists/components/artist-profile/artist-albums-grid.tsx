import { albumKey } from "@/features/artists/lib/album-key"
import type { ArtistAlbum } from "@/features/artists/types"
import { EmptyState } from "@/shared/ui/empty-state"
import { ImageWithFallback } from "@/shared/ui/image-with-fallback"
import { QueryState } from "@/shared/ui/query-state"
import { Spinner } from "@/shared/ui/spinner"
import { Disc3 } from "lucide-react"
import { Link } from "react-router-dom"

interface ArtistAlbumsGridProps {
    slug: string
    query: {
        isLoading: boolean
        isError: boolean
        refetch: () => unknown
        data?: { albums: ArtistAlbum[] } | null
    }
}

export function ArtistAlbumsGrid({ slug, query }: ArtistAlbumsGridProps) {
    const albums = query.data?.albums ?? []
    return (
        <QueryState
            query={query}
            loading={
                <div className='flex justify-center pt-12'>
                    <Spinner size='xl' className='text-primary-hover h-10 w-10' />
                </div>
            }
            isEmpty={albums.length === 0}
            empty={
                <EmptyState
                    icon={Disc3}
                    className='py-16'
                    title='No albums'
                    description='No albums available for this artist.'
                />
            }
        >
            <div className='grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5'>
                {albums.map((album) => {
                    const cover = album.cover_image_url ?? album.songs[0]?.thumbnail ?? ""
                    return (
                        <Link
                            key={album.id ?? album.name}
                            to={`/artists/${slug}/album/${albumKey(album)}`}
                            className='group border-ink-200 bg-surface hover:border-brand-300 focus-visible:ring-ring cursor-pointer rounded-2xl border p-3 shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg focus-visible:ring-2 focus-visible:outline-none dark:border-white/10'
                        >
                            <div className='relative aspect-square w-full overflow-hidden rounded-xl'>
                                <ImageWithFallback
                                    src={cover}
                                    alt={album.name}
                                    className='h-full w-full'
                                    fallback={<Disc3 className='h-10 w-10 text-white' />}
                                />
                            </div>
                            <h3 className='mt-3 truncate text-sm font-semibold dark:text-white'>
                                {album.name}
                            </h3>
                            <p className='text-fg-muted mt-0.5 text-xs'>
                                {album.songs.length} {album.songs.length === 1 ? "song" : "songs"}
                            </p>
                        </Link>
                    )
                })}
            </div>
        </QueryState>
    )
}
