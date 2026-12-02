import { SongBrowser } from "@/features/library"
import { useArtist, useArtistAlbums } from "@/features/artists/hooks/use-artists"
import { usePlayerStore } from "@/features/player"
import { useTitle } from "@/shared/hooks/use-title"
import { slugify } from "@/shared/lib/format"
import type { ArtistSong } from "@/shared/types"
import { AnimatePresence, motion } from "framer-motion"
import { PageSpinner } from "@/features/artists/components/artists-browser/page-spinner"
import { EmptyState } from "@/shared/ui/empty-state"
import { QueryState } from "@/shared/ui/query-state"
import { ChevronLeft, Disc3 } from "lucide-react"
import { useMemo } from "react"
import { Link, useParams } from "react-router-dom"

export default function ArtistAlbum() {
    const { slug, albumKey } = useParams<{ slug: string; albumKey: string }>()
    const { data: artist } = useArtist(slug ?? null)
    const albumsQuery = useArtistAlbums(slug ?? null)
    const setPlaylist = usePlayerStore((s) => s.setPlaylist)

    const album = useMemo(() => {
        if (!albumKey) return undefined
        const key = decodeURIComponent(albumKey)
        return (albumsQuery.data?.albums ?? []).find((a) => a.id === key || slugify(a.name) === key)
    }, [albumsQuery.data, albumKey])

    useTitle(album ? album.name : "Album")

    const songs = album?.songs ?? []
    const handlePlay = (list: ArtistSong[], index: number) => {
        setPlaylist(
            list.map((s) => ({ ...s, created_at: s.created_at ?? "" })),
            index,
            `album:${album?.id ?? album?.name}`,
        )
    }

    return (
        <div className='pb-page-end mx-auto w-full max-w-375 px-4 pt-4'>
            <Link
                to={`/artists/${slug}`}
                className='text-ink-500 hover:text-primary mb-6 flex w-fit cursor-pointer items-center gap-1 text-sm transition-colors'
            >
                <ChevronLeft className='h-4 w-4' /> {artist?.name ?? "Artist"}
            </Link>

            <QueryState
                query={albumsQuery}
                loading={<PageSpinner />}
                isEmpty={!album}
                empty={
                    <EmptyState
                        icon={Disc3}
                        className='py-16'
                        title='Album not found'
                        description='This album may have been removed.'
                    />
                }
            >
                {album && (
                    <AnimatePresence mode='wait'>
                        <motion.div
                            key={album.id ?? album.name}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -8 }}
                            transition={{ duration: 0.2 }}
                        >
                            <div className='mb-8 flex flex-col items-center gap-6 sm:flex-row sm:items-end'>
                                <div className='shrink-0'>
                                    {(album.cover_image_url ?? songs[0]?.thumbnail) ? (
                                        <img
                                            src={album.cover_image_url ?? songs[0]?.thumbnail}
                                            alt={album.name}
                                            referrerPolicy='no-referrer'
                                            className='h-44 w-44 rounded-2xl object-cover shadow-lg sm:h-56 sm:w-56'
                                        />
                                    ) : (
                                        <div className='from-brand-400 to-primary-hover flex h-44 w-44 items-center justify-center rounded-2xl bg-gradient-to-br shadow-lg sm:h-56 sm:w-56'>
                                            <Disc3 className='h-16 w-16 text-white' />
                                        </div>
                                    )}
                                </div>
                                <div className='min-w-0 flex-1 text-center sm:text-left'>
                                    <p className='text-primary text-xs font-medium tracking-wide uppercase'>
                                        Album
                                    </p>
                                    <h1 className='m-0 text-3xl leading-none font-bold capitalize dark:text-white'>
                                        {album.name}
                                    </h1>
                                    <p className='text-fg-muted mt-2 text-sm'>
                                        {songs.length} {songs.length === 1 ? "song" : "songs"}
                                    </p>
                                </div>
                            </div>

                            <SongBrowser songs={songs} onPlay={handlePlay} />
                        </motion.div>
                    </AnimatePresence>
                )}
            </QueryState>
        </div>
    )
}
