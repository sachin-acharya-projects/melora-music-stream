import type { HistoryItem } from "@/features/history"
import type { Song } from "@/shared/types"

type LooseSong = Omit<Song, "created_at"> & { created_at?: string | null }

export const withCreatedAt = (song: LooseSong): Song => ({
    ...song,
    created_at: song.created_at ?? "",
})

export const historyItemToSong = (item: HistoryItem): Song | null =>
    item.song
        ? {
              id: item.song.id,
              title: item.song.title ?? "",
              uploader: item.song.uploader ?? "",
              thumbnail: item.song.thumbnail ?? "",
              duration: item.song.duration ?? 0,
              created_at: item.played_at ?? "",
          }
        : null

/** Flatten collections of songs, keeping the first occurrence of each id. */
export function uniqueSongs(collections: { songs: LooseSong[] }[]): Song[] {
    const seen = new Set<string>()
    const songs: Song[] = []
    for (const collection of collections) {
        for (const song of collection.songs) {
            if (song.id && !seen.has(song.id)) {
                seen.add(song.id)
                songs.push(withCreatedAt(song))
            }
        }
    }
    return songs
}
