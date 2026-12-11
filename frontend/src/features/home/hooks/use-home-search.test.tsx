import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { act, renderHook, waitFor } from "@testing-library/react"
import type { ReactNode } from "react"
import { describe, expect, it, vi } from "vitest"

let resolveSearch: () => void = () => undefined
const search = vi.fn(
    () =>
        new Promise((resolve) => {
            resolveSearch = () =>
                resolve({
                    top_result: null,
                    artists: [],
                    songs: [],
                    albums: [],
                    playlists: [],
                    videos: [],
                })
        }),
)
vi.mock("@/features/search/api", () => ({
    searchApi: {
        search,
        getSearchSuggestions: vi.fn().mockResolvedValue([]),
        invalidateCache: vi.fn(),
    },
    searchHistoryApi: { getRecent: vi.fn().mockResolvedValue([]) },
}))

const { useHomeSearch } = await import("@/features/home/hooks/use-home-search")

describe("useHomeSearch", () => {
    it("refreshes search history after the search response, not on submit", async () => {
        const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
        const invalidate = vi.spyOn(client, "invalidateQueries")
        const historyRefreshes = () =>
            invalidate.mock.calls.filter(
                ([filters]) => JSON.stringify(filters?.queryKey) === '["search-history"]',
            ).length
        function Wrapper({ children }: { children: ReactNode }) {
            return <QueryClientProvider client={client}>{children}</QueryClientProvider>
        }
        const { result } = renderHook(() => useHomeSearch(), { wrapper: Wrapper })

        act(() => result.current.submit("radiohead"))
        await waitFor(() => expect(search).toHaveBeenCalledWith("radiohead"))
        expect(historyRefreshes()).toBe(0)

        act(() => resolveSearch())
        await waitFor(() => expect(historyRefreshes()).toBe(1))
    })
})
