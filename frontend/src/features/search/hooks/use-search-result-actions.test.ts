import { act, renderHook } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import { useSearchResultActions } from "@/features/search/hooks/use-search-result-actions"
import type { SearchTopResult } from "@/features/search/types"

const deps = () => ({
    onPlayTopResult: vi.fn(),
    onPlayCollection: vi.fn().mockResolvedValue([{ id: "s1" }]),
    onPlayArtist: vi.fn().mockResolvedValue(undefined),
    onQueueSongs: vi.fn(),
})

describe("useSearchResultActions", () => {
    it("queues a song top result directly", async () => {
        const d = deps()
        const { result } = renderHook(() => useSearchResultActions(d))
        const top: SearchTopResult = { type: "song", id: "v1", title: "T" }
        await act(() => result.current.queueTop(top))
        expect(d.onQueueSongs).toHaveBeenCalledWith([expect.objectContaining({ id: "v1" })])
        expect(d.onPlayCollection).not.toHaveBeenCalled()
    })

    it("resolves an album top result to its tracks before opening the playlist picker", async () => {
        const d = deps()
        const { result } = renderHook(() => useSearchResultActions(d))
        await act(() =>
            result.current.addTopToPlaylist({ type: "album", id: "a1", audio_playlist_id: "pl1" }),
        )
        expect(d.onPlayCollection).toHaveBeenCalledWith("pl1")
        expect(result.current.playlistTarget).toEqual([{ id: "s1" }])
        expect(result.current.playingKey).toBeNull()
    })

    it("ignores artist top results for queueing", async () => {
        const d = deps()
        const { result } = renderHook(() => useSearchResultActions(d))
        await act(() => result.current.queueTop({ type: "artist", name: "X" }))
        expect(d.onQueueSongs).not.toHaveBeenCalled()
    })
})
