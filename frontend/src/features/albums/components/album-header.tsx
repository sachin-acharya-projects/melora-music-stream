import { toFavoritePayload } from "@/features/albums/api"
import { useFavoriteAlbum, useUnfavoriteAlbum } from "@/features/albums/hooks/use-albums"
import type { AlbumDetail } from "@/features/albums/types"
import { cn } from "@/shared/lib/cn"
import { ImageWithFallback } from "@/shared/ui/image-with-fallback"
import { Heart, Music2, Play } from "lucide-react"

interface AlbumHeaderProps {
    album: AlbumDetail
    isFavorite: boolean
    canPlay: boolean
    onPlayAll: () => void
}

export function AlbumHeader({ album, isFavorite, canPlay, onPlayAll }: AlbumHeaderProps) {
    const favoriteAlbum = useFavoriteAlbum()
    const unfavoriteAlbum = useUnfavoriteAlbum()

    const toggleFavorite = () => {
        if (isFavorite) {
            unfavoriteAlbum.mutate(album.browse_id)
            return
        }
        favoriteAlbum.mutate({
            browseId: album.browse_id,
            payload: toFavoritePayload({
                id: album.browse_id,
                title: album.title,
                artists: album.artist_name ? [album.artist_name] : [],
                year: album.year,
                thumbnail: album.thumbnail_url ?? "",
                audio_playlist_id: album.audio_playlist_id,
            }),
        })
    }

    return (
        <div className='mb-8 flex flex-col gap-6 md:flex-row'>
            <div className='w-48 shrink-0'>
                <ImageWithFallback
                    src={album.thumbnail_url}
                    alt={album.title}
                    className='aspect-square w-full rounded-lg'
                    fallback={<Music2 className='text-ink-400 h-12 w-12' />}
                />
            </div>
            <div className='flex flex-col justify-end gap-3'>
                <span className='text-ink-400 text-xs tracking-wide uppercase'>Album</span>
                <h1 className='text-3xl font-bold dark:text-white'>{album.title}</h1>
                {album.artist_name && <p className='text-fg-muted'>{album.artist_name}</p>}
                <div className='mt-2 flex items-center gap-3'>
                    <button
                        type='button'
                        onClick={onPlayAll}
                        disabled={!canPlay}
                        className='bg-primary hover:bg-primary-hover flex cursor-pointer items-center gap-2 rounded-full px-5 py-2.5 font-medium text-white transition-colors disabled:opacity-50'
                    >
                        <Play className='h-4 w-4 fill-current' />
                        Play all
                    </button>
                    <button
                        type='button'
                        onClick={toggleFavorite}
                        aria-pressed={isFavorite}
                        className='flex cursor-pointer items-center gap-2 rounded-full border px-4 py-2.5 text-sm font-medium transition-colors dark:border-white/10'
                    >
                        <Heart
                            className={cn("h-4 w-4", isFavorite && "text-primary fill-current")}
                        />
                        {isFavorite ? "Favorited" : "Favorite"}
                    </button>
                </div>
            </div>
        </div>
    )
}
