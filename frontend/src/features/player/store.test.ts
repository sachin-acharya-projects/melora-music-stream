import { beforeEach, describe, expect, it, vi } from "vitest"

import type { Song } from "@/shared/types"

const updateState = vi.fn().mockResolvedValue(undefined)
vi.mock("@/features/player/api", () => ({
    playerApi: { updateState, getState: vi.fn() },
}))

const { usePlayerStore } = await import("@/features/player/store")

const song = (id: string): Song => ({
    id,
    title: id,
    uploader: "artist",
    thumbnail: "",
    duration: 180,
    created_at: "",
})

describe("player store", () => {
    beforeEach(() => {
        usePlayerStore.getState().reset()
        usePlayerStore.setState({ isInitialized: true })
        updateState.mockClear()
    })

    it("previous() does not wrap to the last song when repeat is off", () => {
        const store = usePlayerStore.getState()
        store.setPlaylist([song("a"), song("b"), song("c")], 0)
        usePlayerStore.getState().playPrevious()
        expect(usePlayerStore.getState().currentSong?.id).toBe("a")
        expect(usePlayerStore.getState().seekTime).toBe(0)
    })

    it("previous() wraps to the last song when repeating the queue", () => {
        usePlayerStore.getState().setPlaylist([song("a"), song("b"), song("c")], 0)
        usePlayerStore.getState().setRepeatMode("all")
        usePlayerStore.getState().playPrevious()
        expect(usePlayerStore.getState().currentSong?.id).toBe("c")
    })

    it("next() stops at the end of the queue when repeat is off", () => {
        usePlayerStore.getState().setPlaylist([song("a")], 0)
        usePlayerStore.getState().playNext()
        expect(usePlayerStore.getState().isPlaying).toBe(false)
        expect(usePlayerStore.getState().currentSong?.id).toBe("a")
    })

    it("stop() (closing the mini player) resets the whole player and syncs", () => {
        usePlayerStore.getState().setPlaylist([song("a"), song("b")], 1)
        usePlayerStore.getState().setProgress(42)
        updateState.mockClear()

        usePlayerStore.getState().stop()

        const state = usePlayerStore.getState()
        expect(state.currentSong).toBeNull()
        expect(state.isPlaying).toBe(false)
        expect(state.playlist).toEqual([])
        expect(state.currentIndex).toBe(-1)
        expect(state.progress).toBe(0)
        expect(state.lastTrack).toMatchObject({ songId: "b", progress: 42 })
        expect(updateState).toHaveBeenCalledWith(
            expect.objectContaining({ last_song_id: null, current_queue: [] }),
        )
    })
})
