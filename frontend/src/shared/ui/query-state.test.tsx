import { fireEvent, render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import { QueryState } from "@/shared/ui/query-state"

describe("QueryState", () => {
    it("shows the loading fallback while loading", () => {
        render(
            <QueryState query={{ isLoading: true, isError: false }} loading={<p>skeleton</p>}>
                <p>content</p>
            </QueryState>,
        )
        expect(screen.getByText("skeleton")).toBeTruthy()
        expect(screen.queryByText("content")).toBeNull()
    })

    it("shows an error with a working retry button", () => {
        const refetch = vi.fn()
        render(
            <QueryState query={{ isLoading: false, isError: true, refetch }}>
                <p>content</p>
            </QueryState>,
        )
        expect(screen.getByRole("alert")).toBeTruthy()
        fireEvent.click(screen.getByRole("button", { name: /try again/i }))
        expect(refetch).toHaveBeenCalledOnce()
    })

    it("shows the empty state when there is nothing to show", () => {
        render(
            <QueryState query={{ isLoading: false, isError: false }} isEmpty empty={<p>none</p>}>
                <p>content</p>
            </QueryState>,
        )
        expect(screen.getByText("none")).toBeTruthy()
    })

    it("renders children on success", () => {
        render(
            <QueryState query={{ isLoading: false, isError: false }}>
                <p>content</p>
            </QueryState>,
        )
        expect(screen.getByText("content")).toBeTruthy()
    })
})
