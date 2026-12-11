/* eslint-disable testing-library/no-node-access -- focus-trap tests assert on document.activeElement */
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { useRef, useState } from "react"
import { describe, expect, it } from "vitest"

import { Dialog } from "@/shared/ui/dialog"

function Harness() {
    const [open, setOpen] = useState(false)
    return (
        <>
            <button onClick={() => setOpen(true)}>Open</button>
            <Dialog open={open} onOpenChange={setOpen} title='Rename playlist'>
                <input aria-label='Name' />
            </Dialog>
        </>
    )
}

describe("Dialog", () => {
    it("is an accessible modal dialog on the modal layer", () => {
        render(<Harness />)
        fireEvent.click(screen.getByText("Open"))
        const dialog = screen.getByRole("dialog", { name: "Rename playlist" })
        expect(dialog.getAttribute("aria-modal")).toBe("true")
        expect(dialog.parentElement?.className).toContain("z-modal")
    })

    it("moves focus inside, closes on Escape and restores focus to the trigger", async () => {
        render(<Harness />)
        const trigger = screen.getByText("Open")
        trigger.focus()
        fireEvent.click(trigger)
        const dialog = screen.getByRole("dialog")
        expect(dialog.contains(document.activeElement)).toBe(true)

        fireEvent.keyDown(document.activeElement ?? dialog, { key: "Escape" })
        expect(screen.queryByRole("dialog")).toBeNull()
        await waitFor(() => expect(document.activeElement).toBe(trigger))
    })

    it("closes from the close button", () => {
        render(<Harness />)
        fireEvent.click(screen.getByText("Open"))
        fireEvent.click(screen.getByRole("button", { name: "Close" }))
        expect(screen.queryByRole("dialog")).toBeNull()
    })
})

describe("Dialog initialFocusRef", () => {
    it("focuses the requested element on open", () => {
        function WithInput() {
            const ref = useRef<HTMLInputElement>(null)
            return (
                <Dialog open onOpenChange={() => {}} title='Rename' initialFocusRef={ref}>
                    <input ref={ref} aria-label='New name' />
                </Dialog>
            )
        }
        render(<WithInput />)
        expect(document.activeElement).toBe(screen.getByLabelText("New name"))
    })
})
