import { RecentlyPlayedCard } from "@/components/recently-played-card/recently-played-card"
import { EmptyState } from "@/components/ui/empty-state"
import { useArtist, useArtistRecentlyPlayed } from "@/hooks/useArtists"
import { usePlayerStore } from "@/hooks/usePlayer"
import { useTitle } from "@/hooks/useTitle"
import { type ArtistSong } from "@/types"
import { ChevronLeft, Clock, Loader2 } from "lucide-react"
import { useNavigate, useParams } from "react-router-dom"

const RECENTLY_PLAYED_LIMIT = 100

export default function ArtistRecentlyPlayed() {
    const navigate = useNavigate()
    const { slug } = useParams<{ slug: string }>()
    const { data: artist } = useArtist(slug ?? null)
    const { data, isLoading } = useArtistRecentlyPlayed(slug ?? null, RECENTLY_PLAYED_LIMIT)
    const songs = data ?? []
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
        <div className='max-w-content mx-auto w-full px-4 pt-4 pb-40'>
            <button
                onClick={() => navigate(`/artists/${slug}`)}
                className='text-muted-foreground hover:text-foreground focus-visible:outline-ring mb-6 flex cursor-pointer items-center gap-1 rounded-sm text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2'
            >
                <ChevronLeft className='h-4 w-4' aria-hidden />
                Back to {artist?.name ?? "artist"}
            </button>

            <div className='mb-6'>
                <h1 className='text-foreground text-2xl font-bold'>
                    Recently played <span className='text-primary'>by you</span>
                </h1>
                <p className='text-muted-foreground mt-1 text-sm'>
                    {songs.length} {songs.length === 1 ? "song" : "songs"} from {artist?.name}
                </p>
            </div>

            {isLoading ? (
                <div className='flex justify-center pt-20'>
                    <Loader2 className='text-primary h-12 w-12 animate-spin' aria-label='Loading' />
                </div>
            ) : songs.length === 0 ? (
                <EmptyState
                    icon={Clock}
                    title='Nothing played yet'
                    description='Songs you listen to will show up here.'
                />
            ) : (
                <div className='grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5'>
                    {songs.map((song, index) => (
                        <RecentlyPlayedCard
                            key={song.id}
                            song={song}
                            onClick={() => handlePlay(songs, index)}
                            className='w-full'
                        />
                    ))}
                </div>
            )}
        </div>
    )
}
