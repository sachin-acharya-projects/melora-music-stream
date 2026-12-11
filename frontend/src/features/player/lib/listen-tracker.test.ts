import { describe, expect, it, vi } from "vitest"

import { listenThresholdSeconds, ListenTracker } from "@/features/player/lib/listen-tracker"
import { usePlayerStore } from "@/features/player/store"
import type { Song } from "@/shared/types"

const song = (id: string, duration = 200): Song => ({
    id,
    title: id,
    uploader: "artist",
    thumbnail: "",
    duration,
    created_at: "",
})

const flush = () => new Promise((resolve) => setTimeout(resolve, 0))

describe("listenThresholdSeconds", () => {
    it("is 30s or half the track, whichever comes first", () => {
        expect(listenThresholdSeconds(200)).toBe(30)
        expect(listenThresholdSeconds(20)).toBe(10)
        expect(listenThresholdSeconds(undefined)).toBe(30)
    })
})

describe("ListenTracker", () => {
    it("records once past the threshold", async () => {
        const record = vi.fn().mockResolvedValue({ id: "entry-1" })
        const tracker = new ListenTracker({ record, updateDuration: vi.fn() })
        tracker.onProgress(song("a"), 10)
        tracker.onProgress(song("a"), 31)
        tracker.onProgress(song("a"), 32)
        await flush()
        expect(record).toHaveBeenCalledTimes(1)
        expect(record).toHaveBeenCalledWith(song("a"), 31)
    })

    it("flushes the real listened duration even if the record call is still in flight", async () => {
        let resolve: (v: { id: string }) => void = () => {}
        const record = vi.fn(() => new Promise<{ id: string }>((r) => (resolve = r)))
        const updateDuration = vi.fn()
        const tracker = new ListenTracker({ record, updateDuration })
        tracker.onProgress(song("a"), 40)
        tracker.finish("a", 95.7)
        resolve({ id: "entry-1" })
        await flush()
        expect(updateDuration).toHaveBeenCalledWith("entry-1", 95)
    })
})

describe("skipping records the real listened duration (regression)", () => {
    it("captures the outgoing track's progress before playNext resets it", async () => {
        const updateDuration = vi.fn()
        const tracker = new ListenTracker({
            record: vi.fn().mockResolvedValue({ id: "entry-a" }),
            updateDuration,
        })
        const store = usePlayerStore.getState()
        store.setPlaylist([song("a"), song("b")], 0)
        usePlayerStore.getState().setProgress(87.4)
        tracker.onProgress(song("a"), 87.4)
        await flush()

        usePlayerStore.getState().playNext()
        const { progress, lastTrack, currentSong } = usePlayerStore.getState()
        expect(currentSong?.id).toBe("b")
        expect(progress).toBe(0)
        expect(lastTrack).toMatchObject({ songId: "a", progress: 87.4 })

        tracker.finish(lastTrack!.songId, lastTrack!.progress)
        expect(updateDuration).toHaveBeenCalledWith("entry-a", 87)
    })
})
