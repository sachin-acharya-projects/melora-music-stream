import { fireEvent, render, screen } from "@testing-library/react"
import { ListMusic } from "lucide-react"
import { describe, expect, it, vi } from "vitest"

import { SongRow } from "@/shared/ui/song-row"

const song = { id: "1", title: "Track", uploader: "Band", thumbnail: "", duration: 125 }

describe("SongRow", () => {
    it.each(["list", "grid"] as const)(
        "%s: row activation, play and actions are real buttons",
        (variant) => {
            const onPlay = vi.fn()
            const onActivate = vi.fn()
            const onQueue = vi.fn()
            render(
                <SongRow
                    song={song}
                    variant={variant}
                    onPlay={onPlay}
                    onActivate={onActivate}
                    selected
                    actions={[{ label: "Add to Queue", icon: ListMusic, onClick: onQueue }]}
                />,
            )
            fireEvent.click(screen.getByRole("button", { name: /Track/, pressed: true }))
            expect(onActivate).toHaveBeenCalledOnce()
            fireEvent.click(screen.getByRole("button", { name: "Play Track" }))
            expect(onPlay).toHaveBeenCalledOnce()
            fireEvent.click(screen.getByRole("button", { name: "Add to Queue" }))
            expect(onQueue).toHaveBeenCalledOnce()
            expect(screen.getByText("2:05")).toBeTruthy()
        },
    )

    it("queue: marks the current entry", () => {
        render(<SongRow song={song} variant='queue' onPlay={vi.fn()} active playing />)
        expect(screen.getByRole("button", { name: /Track/ }).getAttribute("aria-current")).toBe(
            "true",
        )
    })
})
