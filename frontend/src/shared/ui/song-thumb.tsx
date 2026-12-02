import { ImageWithFallback } from "@/shared/ui/image-with-fallback"
import { type Song } from "@/shared/types"

export function SongThumb({ song }: { song: Pick<Song, "thumbnail" | "title"> }) {
    return (
        <ImageWithFallback
            src={song.thumbnail}
            alt={song.title}
            className='h-full w-full'
        />
    )
}
