import { usePlayerStore } from "@/features/player/store"

/** Seek relative to the current position, clamped to [0, duration]. Reads fresh state. */
export function seekBy(delta: number): void {
    const { progress, duration, seekTo } = usePlayerStore.getState()
    const upper = duration > 0 ? duration : progress + delta
    seekTo(Math.min(Math.max(0, progress + delta), upper))
}

export function cycleRepeatMode(): void {
    const { repeatMode, setRepeatMode } = usePlayerStore.getState()
    setRepeatMode(repeatMode === "none" ? "all" : repeatMode === "all" ? "one" : "none")
}
