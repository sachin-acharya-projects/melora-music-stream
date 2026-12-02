import { describe, expect, it } from "vitest"
import {
    formatHistoryDay,
    groupHistoryByDay,
    historyItemToSong,
} from "@/features/history/lib/history-format"
import type { HistoryItem } from "@/features/history/types"

const now = new Date("2026-03-10T12:00:00")
const item = (id: string, title: string, playedAt: string): HistoryItem => ({
    id,
    played_at: playedAt,
    play_duration: 10,
    context_playlist_id: null,
    song: {
        id: `s-${id}`,
        title,
        uploader: "Band",
        thumbnail: "",
        duration: 100,
    } as HistoryItem["song"],
})

describe("history format", () => {
    it("labels today and yesterday", () => {
        expect(formatHistoryDay("2026-03-10T08:00:00", now)).toBe("Today")
        expect(formatHistoryDay("2026-03-09T08:00:00", now)).toBe("Yesterday")
        expect(formatHistoryDay(null, now)).toBe("Unknown")
    })

    it("groups by day and filters by title or artist", () => {
        const items = [
            item("1", "Alpha", "2026-03-10T08:00:00"),
            item("2", "Beta", "2026-03-10T07:00:00"),
            item("3", "Gamma", "2026-03-09T07:00:00"),
        ]
        expect(groupHistoryByDay(items, "", now).map(([day, xs]) => [day, xs.length])).toEqual([
            ["Today", 2],
            ["Yesterday", 1],
        ])
        expect(groupHistoryByDay(items, "gam", now)).toHaveLength(1)
    })

    it("maps entries without a song to null", () => {
        expect(historyItemToSong({ ...item("1", "A", "x"), song: null })).toBeNull()
        expect(historyItemToSong(item("1", "A", "2026-03-10"))?.id).toBe("s-1")
    })
})
