import type { ArtistSong } from "@/shared/types"

export type SongSortField = "title" | "uploader" | "duration" | "created_at"
export type SortOrder = "asc" | "desc"

function sortValue(song: ArtistSong, field: SongSortField): string | number {
    if (field === "duration") return song.duration
    if (field === "created_at") return song.created_at ?? ""
    return (song[field] ?? "").toLowerCase()
}

/** Case-insensitive title/artist filter followed by a stable sort. */
export function filterAndSortSongs(
    songs: ArtistSong[],
    term: string,
    field: SongSortField,
    order: SortOrder,
): ArtistSong[] {
    const needle = term.trim().toLowerCase()
    const base = needle
        ? songs.filter(
              (song) =>
                  (song.title || "").toLowerCase().includes(needle) ||
                  (song.uploader || "").toLowerCase().includes(needle),
          )
        : songs
    return [...base].sort((a, b) => {
        const av = sortValue(a, field)
        const bv = sortValue(b, field)
        const cmp = av < bv ? -1 : av > bv ? 1 : 0
        return order === "asc" ? cmp : -cmp
    })
}
