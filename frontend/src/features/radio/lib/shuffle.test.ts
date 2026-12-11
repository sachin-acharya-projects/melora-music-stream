import { describe, expect, it } from "vitest"

import { shuffled } from "@/features/radio/lib/shuffle"

describe("shuffled", () => {
    it("returns a permutation without mutating the input", () => {
        const input = [1, 2, 3, 4, 5]
        const out = shuffled(input, () => 0)
        expect(out).toHaveLength(5)
        expect([...out].sort()).toEqual(input)
        expect(input).toEqual([1, 2, 3, 4, 5])
    })
})
