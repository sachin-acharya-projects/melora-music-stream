import { describe, expect, it } from "vitest"

import type { HistoryItem } from "@/features/history"
import { historyItemToSong, uniqueSongs } from "@/features/home/lib/song-mappers"

const s = (id: string) => ({ id, title: id, uploader: "u", thumbnail: "", duration: 1 })

describe("home song mappers", () => {
    it("dedupes songs across collections, keeping order", () => {
        const result = uniqueSongs([{ songs: [s("a"), s("b")] }, { songs: [s("b"), s("c")] }])
        expect(result.map((x) => x.id)).toEqual(["a", "b", "c"])
        expect(result[0].created_at).toBe("")
    })

    it("maps history items and drops ones without a song", () => {
        expect(historyItemToSong({ song: null } as unknown as HistoryItem)).toBeNull()
        const mapped = historyItemToSong({
            song: { id: "x", title: "T" },
            played_at: "2024-01-01",
        } as unknown as HistoryItem)
        expect(mapped).toMatchObject({
            id: "x",
            title: "T",
            uploader: "",
            created_at: "2024-01-01",
        })
    })
})
