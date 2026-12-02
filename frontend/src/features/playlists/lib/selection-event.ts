import type { MouseEvent } from "react"

/**
 * useSongSelection ignores clicks whose target is inside a <button> (they
 * used to be the play/queue buttons nested in a clickable row). SongRow's row
 * activation is itself a button, so forward only what the selection logic
 * needs (shift-range) with a neutral target.
 */
export function toSelectionEvent(event: MouseEvent): MouseEvent {
    return { shiftKey: event.shiftKey, target: document.body } as unknown as MouseEvent
}
