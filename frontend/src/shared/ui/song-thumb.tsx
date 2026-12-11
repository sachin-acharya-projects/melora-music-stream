import type { Song } from "@/shared/types"
import { ImageWithFallback } from "@/shared/ui/image-with-fallback"

export function SongThumb({ song }: { song: Pick<Song, "thumbnail" | "title"> }) {
    return <ImageWithFallback src={song.thumbnail} alt={song.title} className='size-full' />
}
