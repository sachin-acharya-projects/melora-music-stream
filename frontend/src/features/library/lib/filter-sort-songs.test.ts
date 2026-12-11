import { describe, expect, it } from "vitest"

import { filterAndSortSongs } from "@/features/library/lib/filter-sort-songs"
import type { ArtistSong } from "@/shared/types"

const song = (id: string, title: string, uploader: string, duration: number): ArtistSong => ({
    id,
    title,
    uploader,
    duration,
    thumbnail: "",
    created_at: null,
})

const songs = [
    song("1", "beta", "Zed", 30),
    song("2", "Alpha", "Amy", 90),
    song("3", "gamma", "Bob", 10),
]

describe("filterAndSortSongs", () => {
    it("sorts case-insensitively", () => {
        expect(filterAndSortSongs(songs, "", "title", "asc").map((s) => s.id)).toEqual([
            "2",
            "1",
            "3",
        ])
        expect(filterAndSortSongs(songs, "", "duration", "desc").map((s) => s.id)).toEqual([
            "2",
            "1",
            "3",
        ])
    })

    it("filters by title or artist", () => {
        expect(filterAndSortSongs(songs, "BOB", "title", "asc").map((s) => s.id)).toEqual(["3"])
    })
})
