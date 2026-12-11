import { act, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { useAdminListState } from "@/features/admin/hooks/use-admin-list-state"

describe("useAdminListState", () => {
    beforeEach(() => vi.useFakeTimers())
    afterEach(() => vi.useRealTimers())

    it("debounces the search and resets to the first page", () => {
        const { result } = renderHook(() => useAdminListState())
        act(() => result.current.setPage(3))
        act(() => result.current.setQuery("daft"))
        expect(result.current.page).toBe(1)
        expect(result.current.debouncedQuery).toBe("")
        void act(() => vi.advanceTimersByTime(250))
        expect(result.current.debouncedQuery).toBe("daft")
    })

    it("resets the page when a filter changes and computes total pages", () => {
        const { result } = renderHook(() => useAdminListState())
        const setFilter = vi.fn()
        act(() => result.current.setPage(2))
        act(() => result.current.resetting(setFilter)("hidden"))
        expect(setFilter).toHaveBeenCalledWith("hidden")
        expect(result.current.page).toBe(1)
        expect(result.current.totalPages(101)).toBe(3)
        expect(result.current.totalPages(undefined)).toBe(1)
    })
})
