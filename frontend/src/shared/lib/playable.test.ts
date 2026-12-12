import { describe, expect, it } from "vitest"

import { toPlayable, withCreatedAt } from "@/shared/lib/playable"

describe("playable", () => {
    it("fills a missing created_at and keeps every other field", () => {
        expect(withCreatedAt({ id: "a", title: "T", created_at: null })).toEqual({
            id: "a",
            title: "T",
            created_at: "",
        })
        expect(withCreatedAt({ id: "b", created_at: "2026-01-01" }).created_at).toBe("2026-01-01")
    })

    it("maps a list", () => {
        expect(toPlayable([{ id: "a" }, { id: "b", created_at: "x" }])).toEqual([
            { id: "a", created_at: "" },
            { id: "b", created_at: "x" },
        ])
    })
})
