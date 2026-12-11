import { type PointerEvent, useRef, useState } from "react"

import { usePlayerStore } from "@/features/player/store"

/** Pointer + keyboard handling for the now-playing seek bar. */
export function useScrubber() {
    const scrubRef = useRef<HTMLDivElement>(null)
    const isScrubbingRef = useRef(false)
    const [previewTime, setPreviewTime] = useState<number | null>(null)

    const moveTo = (clientX: number) => {
        const rect = scrubRef.current?.getBoundingClientRect()
        if (!rect) return
        const { duration, seekTo } = usePlayerStore.getState()
        const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width))
        const time = Math.round(ratio * duration)
        setPreviewTime(time)
        if (isScrubbingRef.current) seekTo(time)
    }

    return {
        scrubRef,
        previewTime,
        handlers: {
            onPointerDown: (e: PointerEvent<HTMLDivElement>) => {
                isScrubbingRef.current = true
                e.currentTarget.setPointerCapture(e.pointerId)
                moveTo(e.clientX)
            },
            onPointerMove: (e: PointerEvent<HTMLDivElement>) => moveTo(e.clientX),
            onPointerUp: () => {
                isScrubbingRef.current = false
            },
            onPointerLeave: () => {
                if (!isScrubbingRef.current) setPreviewTime(null)
            },
        },
    }
}
