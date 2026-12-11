import { type RefObject, useEffect, useRef } from "react"

/** Calls `handler` on pointer-down outside `ref` (and on Escape) while `enabled`. */
export function useClickOutside<T extends HTMLElement>(
    ref: RefObject<T | null>,
    handler: () => void,
    enabled = true,
): void {
    const handlerRef = useRef(handler)
    useEffect(() => {
        handlerRef.current = handler
    }, [handler])

    useEffect(() => {
        if (!enabled) return
        const onPointerDown = (event: MouseEvent | TouchEvent) => {
            const el = ref.current
            if (el && !el.contains(event.target as Node)) handlerRef.current()
        }
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") handlerRef.current()
        }
        document.addEventListener("mousedown", onPointerDown)
        document.addEventListener("touchstart", onPointerDown)
        document.addEventListener("keydown", onKeyDown)
        return () => {
            document.removeEventListener("mousedown", onPointerDown)
            document.removeEventListener("touchstart", onPointerDown)
            document.removeEventListener("keydown", onKeyDown)
        }
    }, [ref, enabled])
}
