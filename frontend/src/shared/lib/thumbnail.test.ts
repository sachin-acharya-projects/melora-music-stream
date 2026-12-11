import { describe, expect, it } from "vitest"

import { rewriteThumbnails } from "@/shared/lib/thumbnail"

describe("rewriteThumbnails", () => {
    it("leaves non-plain objects such as Blobs untouched", () => {
        const blob = new Blob(["x"], { type: "audio/mpeg" })
        expect(rewriteThumbnails(blob)).toBe(blob)
    })

    it("walks plain objects and arrays", () => {
        const value = { songs: [{ title: "a" }] }
        expect(rewriteThumbnails(value)).toEqual(value)
    })
})
