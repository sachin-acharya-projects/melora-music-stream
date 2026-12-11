import { fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { ErrorBoundary, isChunkLoadError } from "@/shared/ui/error-boundary"

let shouldThrow: Error | null = null

function Bomb() {
    if (shouldThrow) throw shouldThrow
    return <p>content</p>
}

const chunkError = () =>
    new TypeError("Failed to fetch dynamically imported module: /assets/page-abc123.js")

describe("ErrorBoundary", () => {
    beforeEach(() => {
        shouldThrow = null
        // React logs caught render errors; keep test output readable.
        vi.spyOn(console, "error").mockImplementation(() => undefined)
    })
    afterEach(() => vi.restoreAllMocks())

    it("shows an error panel instead of unmounting, and retry recovers", () => {
        shouldThrow = new Error("boom")
        render(
            <ErrorBoundary>
                <Bomb />
            </ErrorBoundary>,
        )
        expect(screen.getByRole("alert").textContent).toContain("Something went wrong")

        shouldThrow = null
        fireEvent.click(screen.getByText("Try again"))
        expect(screen.getByText("content")).toBeTruthy()
    })

    it("clears the error when resetKey changes (navigation)", () => {
        shouldThrow = new Error("boom")
        const { rerender } = render(
            <ErrorBoundary resetKey='/a'>
                <Bomb />
            </ErrorBoundary>,
        )
        expect(screen.getByRole("alert")).toBeTruthy()

        shouldThrow = null
        rerender(
            <ErrorBoundary resetKey='/b'>
                <Bomb />
            </ErrorBoundary>,
        )
        expect(screen.getByText("content")).toBeTruthy()
    })

    it("reloads once for a failed chunk load, then not again within the cooldown", () => {
        const reload = vi.fn()
        shouldThrow = chunkError()
        const { unmount } = render(
            <ErrorBoundary reload={reload}>
                <Bomb />
            </ErrorBoundary>,
        )
        expect(reload).toHaveBeenCalledOnce()
        expect(screen.getByRole("alert").textContent).toContain("A new version is available")
        unmount()

        render(
            <ErrorBoundary reload={reload}>
                <Bomb />
            </ErrorBoundary>,
        )
        expect(reload).toHaveBeenCalledOnce()
    })
})

describe("isChunkLoadError", () => {
    it("recognises browser chunk-load failures only", () => {
        expect(isChunkLoadError(chunkError())).toBe(true)
        expect(isChunkLoadError(new TypeError("Importing a module script failed."))).toBe(true)
        expect(isChunkLoadError(new Error("Cannot read properties of undefined"))).toBe(false)
        expect(isChunkLoadError("not an error")).toBe(false)
    })
})
