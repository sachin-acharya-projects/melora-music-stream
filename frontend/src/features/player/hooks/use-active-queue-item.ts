import { useCallback, useEffect, useRef, useState } from "react"

/**
 * Keeps the active queue entry in view: auto-scrolls when it changes and
 * reports whether the user has scrolled it out of the visible list area.
 */
export function useActiveQueueItem(deps: readonly unknown[]) {
    const listRef = useRef<HTMLDivElement>(null)
    const activeItemRef = useRef<HTMLButtonElement>(null)
    const [isCurrentOffscreen, setIsCurrentOffscreen] = useState(false)

    const scrollToActive = useCallback(() => {
        const container = listRef.current
        const item = activeItemRef.current
        if (!container || !item) return
        const top =
            item.offsetTop -
            container.offsetTop -
            container.clientHeight / 2 +
            item.clientHeight / 2
        container.scrollTo({ top, behavior: "smooth" })
    }, [])

    useEffect(() => {
        scrollToActive()
        // eslint-disable-next-line react-hooks/exhaustive-deps -- re-run when the queue/position changes
    }, deps)

    useEffect(() => {
        const container = listRef.current
        if (!container) return
        const check = () => {
            const item = activeItemRef.current
            if (!item) {
                setIsCurrentOffscreen(false)
                return
            }
            const itemTop = item.offsetTop
            const itemBottom = itemTop + item.clientHeight
            const visible =
                itemTop >= container.scrollTop - 8 &&
                itemBottom <= container.scrollTop + container.clientHeight + 8
            setIsCurrentOffscreen(!visible)
        }
        container.addEventListener("scroll", check)
        const id = requestAnimationFrame(check)
        return () => {
            container.removeEventListener("scroll", check)
            cancelAnimationFrame(id)
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps -- re-measure when the queue changes
    }, deps)

    return { listRef, activeItemRef, isCurrentOffscreen, scrollToActive }
}
