import { act, renderHook } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { useSongSelection } from "@/shared/hooks/use-song-selection"

const songs = ["a", "b", "c"].map((id) => ({
    id,
    title: id,
    uploader: "",
    thumbnail: "",
    duration: 1,
    created_at: "",
}))

describe("useSongSelection", () => {
    it("toggles when activated from a button (SongRow) and range-selects with shift", () => {
        const button = document.createElement("button")
        const { result } = renderHook(() => useSongSelection())
        act(() => result.current.toggleSelect("a", { shiftKey: false, target: button }, songs))
        expect(result.current.selectedSongIds).toEqual(["a"])
        act(() => result.current.toggleSelect("c", { shiftKey: true, target: button }, songs))
        expect(result.current.selectedSongIds).toEqual(["a", "b", "c"])
    })

    it("ignores presses on a drag handle", () => {
        const handle = document.createElement("div")
        handle.className = "drag-handle"
        const { result } = renderHook(() => useSongSelection())
        act(() => result.current.toggleSelect("a", { shiftKey: false, target: handle }, songs))
        expect(result.current.selectedSongIds).toEqual([])
    })
})
