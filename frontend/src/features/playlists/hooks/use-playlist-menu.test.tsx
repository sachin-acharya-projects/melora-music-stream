import { act, renderHook } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

import type { Playlist, Song } from "@/shared/types"

const removeSongs = vi.fn()
const addSongsBulk = vi.fn().mockResolvedValue(undefined)
const getById = vi.fn()
vi.mock("@/features/playlists/hooks/use-playlists", () => ({
    usePlaylists: () => ({ removeSongs, addSongsBulk, isAddingBulk: false, isRemoving: false }),
    usePlaylist: () => ({ data: undefined }),
}))
vi.mock("@/features/playlists/api", () => ({ playlistService: { getById } }))
vi.mock("@/features/queue", () => ({
    useQueueStore: (select: (s: { add: () => void }) => unknown) => select({ add: vi.fn() }),
}))
vi.mock("react-toastify", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const { usePlaylistMenu } = await import("@/features/playlists/hooks/use-playlist-menu")

const song = (id: string) => ({
    id,
    title: id,
    uploader: "",
    thumbnail: "",
    duration: 1,
    created_at: "",
})
const playlist = (id: string, songs: Song[] = []) =>
    ({ id, name: id, songs }) as unknown as Playlist

describe("usePlaylistMenu", () => {
    beforeEach(() => {
        removeSongs.mockReset()
        addSongsBulk.mockClear()
    })

    it("deduplicates by removing repeated song ids", () => {
        const a = playlist("a", [song("1"), song("2"), song("1"), song("1")])
        const { result } = renderHook(() => usePlaylistMenu({ playlists: [a] }))
        act(() => result.current.openDedup(a))
        expect(result.current.dedupCount).toBe(2)
        act(() => result.current.confirmDedup())
        expect(removeSongs).toHaveBeenCalledWith({ playlistId: "a", songIds: ["1", "1"] })
        expect(result.current.dedupTarget).toBeNull()
    })

    it("merges only songs missing from the target", async () => {
        const a = playlist("a", [song("1"), song("2")])
        const b = playlist("b")
        getById.mockResolvedValue({ songs: [song("2")] })
        const { result } = renderHook(() => usePlaylistMenu({ playlists: [a, b] }))
        act(() => result.current.openMerge(a))
        expect(result.current.merge?.targetId).toBe("b")
        await act(() => result.current.confirmMerge())
        expect(addSongsBulk).toHaveBeenCalledWith({ playlistId: "b", songs: [song("1")] })
        expect(result.current.merge).toBeNull()
    })
})
