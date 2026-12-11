import { useEffect } from "react"

import { usePlayerStore } from "@/features/player/store"

const SEEK_STEP_SECONDS = 10
const VOLUME_STEP = 0.1

function isEditable(target: EventTarget | null): boolean {
    if (!(target instanceof HTMLElement)) return false
    return (
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.tagName === "SELECT" ||
        target.isContentEditable
    )
}

/** Handles one key press against the current player state. Returns true if handled. */
export function handlePlayerShortcut(event: KeyboardEvent): boolean {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return false
    if (isEditable(event.target)) return false
    const store = usePlayerStore.getState()
    if (!store.currentSong) return false

    const seekBy = (delta: number) => {
        const upper = store.duration > 0 ? store.duration : store.progress + delta
        store.seekTo(Math.min(Math.max(0, store.progress + delta), upper))
    }

    switch (event.key.toLowerCase()) {
        case " ":
            // Let a focused button handle its own Space activation.
            if (event.target instanceof HTMLButtonElement) return false
            event.preventDefault()
            store.togglePlay()
            return true
        case "arrowleft":
            seekBy(-SEEK_STEP_SECONDS)
            return true
        case "arrowright":
            seekBy(SEEK_STEP_SECONDS)
            return true
        case "arrowup":
            event.preventDefault()
            store.setVolume(Math.min(1, store.volume + VOLUME_STEP))
            return true
        case "arrowdown":
            event.preventDefault()
            store.setVolume(Math.max(0, store.volume - VOLUME_STEP))
            return true
        case "n":
            store.playNext()
            return true
        case "p":
            store.playPrevious()
            return true
        default:
            return false
    }
}

/**
 * Player keyboard shortcuts. The listener is registered once (it reads the
 * latest state from the store on each key press), not re-bound every tick.
 */
export function usePlayerShortcuts(enabled = true): void {
    useEffect(() => {
        if (!enabled) return
        window.addEventListener("keydown", handlePlayerShortcut)
        return () => window.removeEventListener("keydown", handlePlayerShortcut)
    }, [enabled])
}
