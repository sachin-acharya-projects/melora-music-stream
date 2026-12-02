import type { StatSong } from "@/features/stats/types"
import type { Song } from "@/shared/types"

export const statSongToSong = (song: StatSong): Song => ({
    id: song.id,
    title: song.title ?? "",
    uploader: song.uploader ?? "",
    thumbnail: song.thumbnail ?? "",
    duration: song.duration ?? 0,
    created_at: "",
})
