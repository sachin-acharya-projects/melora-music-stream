import { ArrowLeft, Heart, Music2, Play } from "lucide-react"
import { Link, useParams } from "react-router-dom"
import { useAlbumDetail, useFavoriteAlbum, useUnfavoriteAlbum } from "@/hooks/useAlbums"
import { usePlayerStore } from "@/hooks/usePlayer"
import { toFavoritePayload } from "@/services/album.service"
import { type SearchAlbumItem } from "@/types"

export default function AlbumDetail() {
    const { browseId } = useParams<{ browseId: string }>()
    const { data, isLoading } = useAlbumDetail(browseId ?? null)
    const setPlaylist = usePlayerStore((s) => s.setPlaylist)
    const favoriteAlbum = useFavoriteAlbum()
    const unfavoriteAlbum = useUnfavoriteAlbum()

    if (isLoading) {
        return <p className='text-muted-foreground p-6'>Loading album…</p>
    }

    if (!data) {
        return (
            <div className='p-10 text-center'>
                <p className='text-muted-foreground'>Album not found.</p>
                <Link to='/playlists' className='text-primary mt-2 inline-block'>
                    Back to search
                </Link>
            </div>
        )
    }

    const { album, is_favorite, tracks } = data

    const payload: SearchAlbumItem = {
        id: album.browse_id,
        title: album.title,
        artists: album.artist_name ? [album.artist_name] : [],
        year: album.year,
        thumbnail: album.thumbnail_url ?? "",
        audio_playlist_id: album.audio_playlist_id,
    }

    const playAll = () => {
        if (tracks.length) {
            setPlaylist(tracks, 0, album.audio_playlist_id ?? undefined)
        }
    }

    const playTrack = (index: number) => {
        setPlaylist(tracks, index, album.audio_playlist_id ?? undefined)
    }

    return (
        <div className='max-w-content mx-auto w-full px-4 pt-4 pb-40'>
            <Link
                to='/'
                className='text-muted-foreground hover:text-primary mb-6 inline-flex items-center gap-2 text-sm transition-colors'
            >
                <ArrowLeft className='h-4 w-4' />
                Back to search
            </Link>

            <div className='mb-8 flex flex-col gap-6 md:flex-row'>
                <div className='w-48 shrink-0'>
                    {album.thumbnail_url ? (
                        <img
                            src={album.thumbnail_url}
                            alt={album.title}
                            referrerPolicy='no-referrer'
                            className='aspect-square w-full rounded-lg object-cover shadow-lg'
                        />
                    ) : (
                        <div className='bg-primary-soft flex aspect-square w-full items-center justify-center rounded-lg'>
                            <Music2 className='text-primary h-12 w-12' aria-hidden />
                        </div>
                    )}
                </div>
                <div className='flex flex-col justify-end gap-3'>
                    <span className='text-primary text-xs tracking-wide uppercase'>Album</span>
                    <h1 className='text-foreground text-3xl font-bold'>{album.title}</h1>
                    {album.artist_name && (
                        <p className='text-muted-foreground'>{album.artist_name}</p>
                    )}
                    <div className='mt-2 flex items-center gap-3'>
                        <button
                            type='button'
                            onClick={playAll}
                            disabled={!tracks.length}
                            className='bg-primary text-primary-foreground hover:bg-primary-hover flex items-center gap-2 rounded-md px-5 py-2.5 font-medium transition-colors disabled:opacity-50'
                        >
                            <Play className='h-4 w-4 fill-current' />
                            Play all
                        </button>
                        <button
                            type='button'
                            onClick={() =>
                                is_favorite
                                    ? unfavoriteAlbum.mutate(album.browse_id)
                                    : favoriteAlbum.mutate({
                                          browseId: album.browse_id,
                                          payload: toFavoritePayload(payload),
                                      })
                            }
                            className='border-border bg-card text-foreground hover:bg-secondary flex items-center gap-2 rounded-md border px-4 py-2.5 text-sm font-medium transition-colors'
                        >
                            <Heart
                                className={`h-4 w-4 ${is_favorite ? "text-primary fill-current" : ""}`}
                            />
                            {is_favorite ? "Favorited" : "Favorite"}
                        </button>
                    </div>
                </div>
            </div>

            <h2 className='text-foreground mb-3 text-lg font-semibold'>Tracks</h2>
            {tracks.length === 0 ? (
                <p className='text-muted-foreground'>No tracks available.</p>
            ) : (
                <ul className='flex flex-col'>
                    {tracks.map((track, index) => (
                        <li
                            key={track.id ?? index}
                            className='hover:bg-secondary flex items-center gap-3 rounded-lg px-2 py-2 transition-colors'
                        >
                            <button
                                type='button'
                                onClick={() => playTrack(index)}
                                className='bg-primary text-primary-foreground flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full'
                                aria-label={`Play ${track.title}`}
                            >
                                <Play className='h-4 w-4 fill-current' />
                            </button>
                            <div className='min-w-0 flex-1'>
                                <p className='text-foreground line-clamp-1 text-sm font-medium'>
                                    {track.title}
                                </p>
                                <p className='text-muted-foreground line-clamp-1 text-xs'>
                                    {track.uploader ?? ""}
                                </p>
                            </div>
                            {typeof track.duration === "number" && (
                                <span className='text-muted-foreground text-xs'>
                                    {Math.floor(track.duration / 60)}:
                                    {String(track.duration % 60).padStart(2, "0")}
                                </span>
                            )}
                        </li>
                    ))}
                </ul>
            )}
        </div>
    )
}
