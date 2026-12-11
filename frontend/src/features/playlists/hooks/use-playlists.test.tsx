import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { act, renderHook, waitFor } from "@testing-library/react"
import type { ReactNode } from "react"
import { describe, expect, it, vi } from "vitest"

const remove = vi.fn().mockResolvedValue(undefined)
vi.mock("@/features/playlists/api", () => ({
    playlistService: { delete: remove, getAll: vi.fn().mockResolvedValue([]) },
}))
vi.mock("react-toastify", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const { usePlaylists } = await import("@/features/playlists/hooks/use-playlists")

describe("usePlaylists bulk delete", () => {
    it("invalidates each deleted playlist's detail, like single delete", async () => {
        const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
        const invalidate = vi.spyOn(client, "invalidateQueries")
        function Wrapper({ children }: { children: ReactNode }) {
            return <QueryClientProvider client={client}>{children}</QueryClientProvider>
        }
        const { result } = renderHook(() => usePlaylists({}, false), { wrapper: Wrapper })

        await act(() => result.current.deletePlaylistsBulk(["p1", "p2"]))

        await waitFor(() => {
            const keys = invalidate.mock.calls.map(([filters]) => filters?.queryKey)
            expect(keys).toEqual(
                expect.arrayContaining([["playlists"], ["playlist", "p1"], ["playlist", "p2"]]),
            )
        })
        expect(remove).toHaveBeenCalledTimes(2)
    })
})
