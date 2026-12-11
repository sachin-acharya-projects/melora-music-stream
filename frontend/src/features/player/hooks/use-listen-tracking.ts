import { useEffect, useState } from "react"

import { useRecordListen, useUpdatePlayDuration } from "@/features/history"
import { ListenTracker } from "@/features/player/lib/listen-tracker"
import { usePlayerStore } from "@/features/player/store"

/**
 * Wires the ListenTracker to the history mutations and to track changes in
 * the player store. The outgoing track's progress is read from the state
 * *before* the change, so skips record the real listened duration.
 */
export function useListenTracking(): ListenTracker {
    const recordListen = useRecordListen()
    const updatePlayDuration = useUpdatePlayDuration()
    const [tracker] = useState(
        () =>
            new ListenTracker({
                record: () => Promise.resolve(null),
                updateDuration: () => undefined,
            }),
    )

    const record = recordListen.mutateAsync
    const update = updatePlayDuration.mutate
    useEffect(() => {
        tracker.setDeps({
            record: (song, playDuration) => record({ song, playDuration }),
            updateDuration: (entryId, playDuration) => update({ entryId, playDuration }),
        })
    }, [tracker, record, update])

    useEffect(
        () =>
            usePlayerStore.subscribe((state, prev) => {
                const outgoing = prev.currentSong
                if (!outgoing || state.currentSong?.queueId === outgoing.queueId) return
                const snapshot =
                    state.lastTrack?.queueId === outgoing.queueId
                        ? state.lastTrack
                        : { songId: outgoing.id, progress: prev.progress }
                tracker.finish(snapshot.songId, snapshot.progress)
            }),
        [tracker],
    )

    return tracker
}
