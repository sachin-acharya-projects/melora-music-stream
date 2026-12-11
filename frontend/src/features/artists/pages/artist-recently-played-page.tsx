import { Clock } from "lucide-react"
import { Link, useParams } from "react-router-dom"

import { PageSpinner } from "@/features/artists/components/artists-browser/page-spinner"
import { useArtist, useArtistRecentlyPlayed } from "@/features/artists/hooks/use-artists"
import { usePlayerStore } from "@/features/player"
import { useTitle } from "@/shared/hooks/use-title"
import type { ArtistSong } from "@/shared/types"
import { EmptyState } from "@/shared/ui/empty-state"
import { QueryState } from "@/shared/ui/query-state"
import { SongCard } from "@/shared/ui/song-card"

const RECENTLY_PLAYED_LIMIT = 100

export default function ArtistRecentlyPlayed() {
    const { slug } = useParams<{ slug: string }>()
    const { data: artist } = useArtist(slug ?? null)
    const recentQuery = useArtistRecentlyPlayed(slug ?? null, RECENTLY_PLAYED_LIMIT)
    const songs = recentQuery.data ?? []
    const setPlaylist = usePlayerStore((s) => s.setPlaylist)

    useTitle(artist ? `Recently played · ${artist.name}` : "Recently played")

    const handlePlay = (list: ArtistSong[], index: number) => {
        setPlaylist(
            list.map((s) => ({ ...s, created_at: s.created_at ?? "" })),
            index,
            `artist:${slug}:recently-played`,
        )
    }

    return (
        <div className='pb-page-end mx-auto w-full max-w-375 px-4 pt-4'>
            <Link
                to={`/artists/${slug}`}
                className='text-ink-500 hover:text-primary mb-6 flex w-fit cursor-pointer items-center gap-1 text-sm transition-colors'
            >
                <Clock className='size-4' /> {artist?.name ?? "Artist"}
            </Link>

            <div className='mb-6'>
                <h1 className='text-2xl font-bold dark:text-white'>
                    Recently played <span className='text-primary'>by you</span>
                </h1>
                <p className='text-fg-muted mt-1 text-sm'>
                    {songs.length} {songs.length === 1 ? "song" : "songs"} from {artist?.name}
                </p>
            </div>

            <QueryState
                query={recentQuery}
                loading={<PageSpinner />}
                isEmpty={songs.length === 0}
                empty={
                    <EmptyState
                        icon={Clock}
                        className='py-16'
                        title='Nothing played yet'
                        description='Songs you listen to will show up here.'
                    />
                }
            >
                <div className='grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5'>
                    {songs.map((song, index) => (
                        <SongCard
                            key={song.id}
                            song={song}
                            onClick={() => handlePlay(songs, index)}
                            className='w-full'
                        />
                    ))}
                </div>
            </QueryState>
        </div>
    )
}
