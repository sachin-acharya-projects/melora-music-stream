import { act, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { useDebounce } from "@/shared/hooks/use-debounce"

describe("useDebounce", () => {
    beforeEach(() => vi.useFakeTimers())
    afterEach(() => vi.useRealTimers())

    it("only publishes the value after it settles", () => {
        const { result, rerender } = renderHook(({ v }) => useDebounce(v, 300), {
            initialProps: { v: "a" },
        })
        rerender({ v: "ab" })
        void act(() => vi.advanceTimersByTime(200))
        rerender({ v: "abc" })
        void act(() => vi.advanceTimersByTime(200))
        expect(result.current).toBe("a")
        void act(() => vi.advanceTimersByTime(100))
        expect(result.current).toBe("abc")
    })
})
