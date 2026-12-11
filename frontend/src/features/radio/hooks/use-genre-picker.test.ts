import { act, renderHook } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { GENRE_PREVIEW_LIMIT, useGenrePicker } from "@/features/radio/hooks/use-genre-picker"

const names = Array.from({ length: 20 }, (_, i) => `genre-${i}`)

describe("useGenrePicker", () => {
    it("previews a limited list until expanded or filtered", () => {
        const { result } = renderHook(() => useGenrePicker(names))
        expect(result.current.visible).toHaveLength(GENRE_PREVIEW_LIMIT)
        expect(result.current.canExpand).toBe(true)
        act(() => result.current.toggleShowAll())
        expect(result.current.visible).toHaveLength(20)
        act(() => result.current.setQuery("genre-1"))
        expect(result.current.visible).toHaveLength(11)
    })

    it("toggles selection", () => {
        const { result } = renderHook(() => useGenrePicker(names))
        act(() => result.current.toggle("genre-3"))
        expect(result.current.selected).toEqual(["genre-3"])
        act(() => result.current.toggle("genre-3"))
        expect(result.current.selected).toEqual([])
    })
})
