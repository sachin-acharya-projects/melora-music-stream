import { act, renderHook } from "@testing-library/react"
import type { ReactNode } from "react"
import { MemoryRouter, useLocation } from "react-router-dom"
import { describe, expect, it } from "vitest"

import { usePageParam } from "@/features/playlists/hooks/use-page-param"

function wrapper(initial: string) {
    function Wrapper({ children }: { children: ReactNode }) {
        return <MemoryRouter initialEntries={[initial]}>{children}</MemoryRouter>
    }
    return Wrapper
}

function useHarness(totalPages: number, enabled: boolean) {
    const result = usePageParam(totalPages, enabled)
    const location = useLocation()
    return { ...result, search: location.search }
}

describe("usePageParam", () => {
    it("clamps an out-of-range page and rewrites the URL", () => {
        const { result } = renderHook(() => useHarness(3, true), {
            wrapper: wrapper("/playlists?playlist=p1&page=9"),
        })
        expect(result.current.page).toBe(3)
        expect(result.current.search).toBe("?playlist=p1&page=3")
    })

    it("drops the param when pagination is off", () => {
        const { result } = renderHook(() => useHarness(3, false), {
            wrapper: wrapper("/playlists?page=2"),
        })
        expect(result.current.search).toBe("")
    })

    it("navigates between pages", () => {
        const { result } = renderHook(() => useHarness(5, true), { wrapper: wrapper("/playlists") })
        act(() => result.current.setPage(2))
        expect(result.current.page).toBe(2)
        act(() => result.current.setPage(1))
        expect(result.current.search).toBe("")
    })
})
