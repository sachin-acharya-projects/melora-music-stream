import type { Song } from "@/shared/types"

// A listen only counts as "recently played" once the user has listened past a
// threshold: 30 seconds or half the track, whichever is reached first.
const MIN_LISTEN_SECONDS = 30
const LISTEN_FRACTION = 0.5

export function listenThresholdSeconds(duration: number | null | undefined): number {
    if (!duration || !Number.isFinite(duration) || duration <= 0) {
        return MIN_LISTEN_SECONDS
    }
    return Math.min(MIN_LISTEN_SECONDS, Math.max(1, duration * LISTEN_FRACTION))
}

export interface ListenTrackerDeps {
    record: (song: Song, playDuration: number) => Promise<{ id?: string } | null | undefined>
    updateDuration: (entryId: string, playDuration: number) => void
}

interface PendingListen {
    songId: string
    entryId: string | null
    recording: boolean
    failed: boolean
    /** Duration to flush once the in-flight record call returns an id. */
    flushOnRecorded: number | null
}

/**
 * Tracks the history entry for the song being listened to. An entry is
 * created once the listen passes the threshold; its play_duration is filled
 * in when the song ends, is skipped or the player is closed.
 */
export class ListenTracker {
    private pending: PendingListen | null = null
    private deps: ListenTrackerDeps

    constructor(deps: ListenTrackerDeps) {
        this.deps = deps
    }

    setDeps(deps: ListenTrackerDeps): void {
        this.deps = deps
    }

    private start(songId: string): PendingListen {
        this.pending = {
            songId,
            entryId: null,
            recording: false,
            failed: false,
            flushOnRecorded: null,
        }
        return this.pending
    }

    /** Called on every timeupdate while playing. */
    onProgress(song: Song, seconds: number, mediaDuration?: number): void {
        const current = this.pending?.songId === song.id ? this.pending : this.start(song.id)
        if (current.entryId || current.recording || current.failed) return

        const threshold = listenThresholdSeconds(
            mediaDuration && Number.isFinite(mediaDuration) && mediaDuration > 0
                ? mediaDuration
                : song.duration,
        )
        if (seconds < threshold) return

        // Mark as in-flight synchronously so rapid ticks can't double-POST.
        current.recording = true
        this.deps
            .record(song, Math.floor(seconds))
            .then((entry) => {
                current.recording = false
                if (entry?.id) {
                    current.entryId = entry.id
                    if (current.flushOnRecorded !== null) {
                        this.deps.updateDuration(entry.id, current.flushOnRecorded)
                        current.flushOnRecorded = null
                    }
                }
            })
            .catch(() => {
                current.failed = true
                current.recording = false
            })
    }

    /** Flush the listened duration of `songId`, captured before any progress reset. */
    finish(songId: string, seconds: number): void {
        const current = this.pending
        if (!current || current.songId !== songId) return
        const listened = Math.floor(seconds)
        if (current.entryId) {
            this.deps.updateDuration(current.entryId, listened)
        } else if (current.recording) {
            current.flushOnRecorded = listened
        }
        this.pending = null
    }
}
