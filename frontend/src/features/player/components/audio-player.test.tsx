import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { act, fireEvent, render, waitFor } from "@testing-library/react"
import { MemoryRouter } from "react-router-dom"
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

import type { Song } from "@/shared/types"

const getStreamUrl = vi.fn()
const invalidateStreamCache = vi.fn().mockResolvedValue(undefined)
vi.mock("@/features/player/api", () => ({
    playerApi: {
        getStreamUrl,
        invalidateStreamCache,
        updateState: vi.fn().mockResolvedValue(undefined),
        getState: vi.fn(),
    },
}))
const toastError = vi.fn()
vi.mock("react-toastify", () => ({ toast: { error: toastError, success: vi.fn() } }))

const { AudioPlayer } = await import("@/features/player/components/audio-player")
const { usePlayerStore } = await import("@/features/player/store")

const song: Song = {
    id: "vid1",
    title: "Song",
    uploader: "Artist",
    thumbnail: "",
    duration: 180,
    created_at: "",
}

const proto = HTMLMediaElement.prototype
const original = { play: proto.play, pause: proto.pause, load: proto.load }

beforeAll(() => {
    proto.play = vi.fn().mockRejectedValue(new Error("not allowed"))
    proto.pause = vi.fn()
    proto.load = vi.fn()
})
afterAll(() => Object.assign(proto, original))

function renderPlayer() {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    return render(
        <QueryClientProvider client={client}>
            <MemoryRouter>
                <AudioPlayer />
            </MemoryRouter>
        </QueryClientProvider>,
    )
}

describe("AudioPlayer", () => {
    beforeEach(() => {
        getStreamUrl.mockReset()
        toastError.mockReset()
        usePlayerStore.getState().reset()
    })

    it("refetches the stream URL once on a media error, then reports the error", async () => {
        getStreamUrl.mockResolvedValue({
            url: "https://media.test/a.mp3",
            title: "",
            thumbnail: "",
        })
        act(() => usePlayerStore.getState().setPlaylist([song], 0))
        const { container } = renderPlayer()
        // <audio> has no ARIA role, so there is no screen.* query for it.
        // eslint-disable-next-line testing-library/no-container, testing-library/no-node-access
        const audio = container.querySelector("audio")!
        await waitFor(() => expect(audio.getAttribute("src")).toBe("https://media.test/a.mp3"))
        expect(getStreamUrl).toHaveBeenCalledTimes(1)

        fireEvent.error(audio)
        await waitFor(() => expect(getStreamUrl).toHaveBeenCalledTimes(2))
        expect(toastError).not.toHaveBeenCalled()

        fireEvent.error(audio)
        await waitFor(() => expect(toastError).toHaveBeenCalledOnce())
        expect(getStreamUrl).toHaveBeenCalledTimes(2)
        expect(usePlayerStore.getState().isPlaying).toBe(false)
    })

    it("does not throw when a repeat-one replay is rejected by the browser", async () => {
        getStreamUrl.mockResolvedValue({
            url: "https://media.test/a.mp3",
            title: "",
            thumbnail: "",
        })
        act(() => {
            usePlayerStore.getState().setPlaylist([song], 0)
            usePlayerStore.getState().setRepeatMode("one")
        })
        const { container } = renderPlayer()
        // <audio> has no ARIA role, so there is no screen.* query for it.
        // eslint-disable-next-line testing-library/no-container, testing-library/no-node-access
        const audio = container.querySelector("audio")!
        await waitFor(() => expect(audio.getAttribute("src")).toBeTruthy())
        fireEvent.ended(audio)
        await waitFor(() => expect(usePlayerStore.getState().isPlaying).toBe(false))
    })
})
