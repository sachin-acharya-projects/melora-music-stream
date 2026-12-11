import { beforeEach, describe, expect, it } from "vitest"

import { cycleRepeatMode, seekBy } from "@/features/player/lib/player-actions"
import { usePlayerStore } from "@/features/player/store"

describe("player actions", () => {
    beforeEach(() => usePlayerStore.getState().reset())

    it("seekBy clamps to the track bounds", () => {
        usePlayerStore.setState({ progress: 5, duration: 100 })
        seekBy(-15)
        expect(usePlayerStore.getState().seekTime).toBe(0)
        usePlayerStore.setState({ progress: 95, duration: 100 })
        seekBy(15)
        expect(usePlayerStore.getState().seekTime).toBe(100)
    })

    it("cycleRepeatMode goes none → all → one → none", () => {
        cycleRepeatMode()
        expect(usePlayerStore.getState().repeatMode).toBe("all")
        cycleRepeatMode()
        expect(usePlayerStore.getState().repeatMode).toBe("one")
        cycleRepeatMode()
        expect(usePlayerStore.getState().repeatMode).toBe("none")
    })
})
