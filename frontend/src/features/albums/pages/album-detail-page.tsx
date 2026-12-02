import { AlbumHeader } from "@/features/albums/components/album-header"
import { useAlbumDetail } from "@/features/albums/hooks/use-albums"
import { usePlayerStore } from "@/features/player"
import { useTitle } from "@/shared/hooks/use-title"
import { EmptyState } from "@/shared/ui/empty-state"
import { QueryState } from "@/shared/ui/query-state"
import { SongRow } from "@/shared/ui/song-row"
import { ArrowLeft, Disc3 } from "lucide-react"
import { Link, useParams } from "react-router-dom"

export default function AlbumDetailPage() {
    const { browseId } = useParams<{ browseId: string }>()
    const albumQuery = useAlbumDetail(browseId ?? null)
    const data = albumQuery.data
    useTitle(data?.album.title ?? "Album")
    const setPlaylist = usePlayerStore((s) => s.setPlaylist)

    const play = (index: number) => {
        if (data?.tracks.length) {
            setPlaylist(data.tracks, index, data.album.audio_playlist_id ?? undefined)
        }
    }

    return (
        <div className='p-6'>
            <Link
                to='/'
                className='mb-6 inline-flex items-center gap-2 text-sm text-fg-muted hover:text-primary'
            >
                <ArrowLeft className='h-4 w-4' />
                Back to search
            </Link>

            <QueryState
                query={albumQuery}
                loading={<p className='text-fg-muted'>Loading album…</p>}
                isEmpty={!data}
                empty={<EmptyState icon={Disc3} title='Album not found' />}
            >
                {data && (
                    <>
                        <AlbumHeader
                            album={data.album}
                            isFavorite={data.is_favorite}
                            canPlay={data.tracks.length > 0}
                            onPlayAll={() => play(0)}
                        />

                        <h2 className='mb-3 text-lg font-semibold dark:text-white'>Tracks</h2>
                        {data.tracks.length === 0 ? (
                            <p className='text-fg-muted'>No tracks available.</p>
                        ) : (
                            <div className='flex flex-col gap-2'>
                                {data.tracks.map((track, index) => (
                                    <SongRow
                                        key={track.id ?? index}
                                        song={track}
                                        onPlay={() => play(index)}
                                    />
                                ))}
                            </div>
                        )}
                    </>
                )}
            </QueryState>
        </div>
    )
}
