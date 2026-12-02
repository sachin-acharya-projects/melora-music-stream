import { useMarkAllNotificationsRead, useNotifications } from "@/hooks/useNotifications"
import { useTitle } from "@/hooks/useTitle"
import { Bell, BellRing, CheckCheck, Loader2 } from "lucide-react"
import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { toast } from "react-toastify"

const formatRelativeTime = (iso: string) => {
    const date = new Date(iso)
    const seconds = Math.round((date.getTime() - Date.now()) / 1000)
    const abs = Math.abs(seconds)
    const units: [number, string][] = [
        [60, "s"],
        [60, "m"],
        [24, "h"],
        [7, "d"],
        [4.345, "w"],
        [12, "mo"],
    ]
    let value = abs
    let unit = "s"
    for (const [divider, nextUnit] of units) {
        if (value < divider) break
        value /= divider
        unit = nextUnit
    }
    const rounded = Math.round(value)
    return seconds < 0 ? `${rounded}${unit} ago` : `in ${rounded}${unit}`
}

export default function Notifications() {
    useTitle("Notifications")
    const navigate = useNavigate()
    const [cursor, setCursor] = useState<string | null>(null)
    const [history, setHistory] = useState<(string | null)[]>([])
    const { data, isLoading } = useNotifications(cursor)
    const markAll = useMarkAllNotificationsRead()

    const items = data?.items ?? []
    const total = data?.total ?? 0
    const hasNext = Boolean(data?.next_page)
    const hasPrev = history.length > 0

    const goNext = () => {
        if (!data?.next_page) return
        setHistory((h) => [...h, cursor])
        setCursor(data.next_page)
    }

    const goPrev = () => {
        if (history.length === 0) return
        const prev = history[history.length - 1]
        setHistory((h) => h.slice(0, -1))
        setCursor(prev)
    }

    const handleOpen = (notification: (typeof items)[number]) => {
        const artistSlug = notification.data?.artist_slug
        if (artistSlug) {
            navigate(`/artists/${encodeURIComponent(String(artistSlug))}`)
        }
    }

    const handleMarkAll = () => {
        markAll.mutate(undefined, {
            onSuccess: (updated) => {
                if (updated > 0)
                    toast.success(
                        `Marked ${updated} notification${updated === 1 ? "" : "s"} as read`,
                    )
            },
        })
    }

    if (isLoading && !data) {
        return (
            <div className='flex justify-center pt-20'>
                <Loader2 className='text-primary h-12 w-12 animate-spin' aria-hidden />
            </div>
        )
    }

    return (
        <div className='max-w-narrow mx-auto w-full px-4 pt-4 pb-40'>
            <div className='mb-8 flex flex-wrap items-end justify-between gap-4'>
                <div>
                    <h1 className='text-foreground text-3xl font-bold'>
                        <span className='text-primary'>Notifications</span>
                    </h1>
                    <p className='text-muted-foreground mt-1 text-sm'>
                        New releases from the artists you follow
                    </p>
                </div>
                <button
                    type='button'
                    onClick={handleMarkAll}
                    disabled={markAll.isPending || (data?.unread_count ?? 0) === 0}
                    className='border-border bg-card text-foreground hover:border-primary/40 flex h-10 cursor-pointer items-center gap-2 rounded-md border px-4 text-sm font-medium transition-colors duration-[150ms] disabled:cursor-not-allowed disabled:opacity-50'
                >
                    <CheckCheck className='text-primary h-4 w-4' aria-hidden />
                    Mark all as read
                </button>
            </div>

            <div className='flex flex-col gap-2'>
                {items.length === 0 ? (
                    <div className='border-border bg-card flex flex-col items-center gap-3 rounded-xl border px-6 py-16 shadow-sm'>
                        <Bell className='text-muted-foreground h-10 w-10' aria-hidden />
                        <p className='text-muted-foreground text-sm'>
                            No notifications yet. Follow artists to get notified about their
                            releases.
                        </p>
                    </div>
                ) : (
                    items.map((notification) => (
                        <button
                            key={notification.id}
                            type='button'
                            onClick={() => handleOpen(notification)}
                            disabled={!notification.data?.artist_slug}
                            className={`border-border bg-card hover:border-primary/40 flex w-full cursor-pointer items-start gap-3 rounded-xl border p-4 text-left shadow-sm transition-colors duration-[150ms] disabled:cursor-default ${
                                notification.is_read ? "opacity-60" : "border-primary"
                            }`}
                        >
                            <div
                                className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                                    notification.is_read
                                        ? "bg-surface-3 text-muted-foreground"
                                        : "bg-primary text-primary-foreground"
                                }`}
                            >
                                <BellRing className='h-4 w-4' aria-hidden />
                            </div>
                            <div className='min-w-0 flex-1'>
                                <div className='flex items-center justify-between gap-2'>
                                    <p className='text-foreground truncate text-sm font-semibold'>
                                        {notification.title}
                                    </p>
                                    <span className='text-muted-foreground shrink-0 text-xs'>
                                        {formatRelativeTime(notification.created_at)}
                                    </span>
                                </div>
                                {notification.message && (
                                    <p className='text-muted-foreground mt-0.5 line-clamp-2 text-sm'>
                                        {notification.message}
                                    </p>
                                )}
                            </div>
                            {!notification.is_read && (
                                <span className='bg-primary mt-1.5 h-2 w-2 shrink-0 rounded-full' />
                            )}
                        </button>
                    ))
                )}
            </div>

            {(hasPrev || hasNext) && (
                <div className='mt-6 flex items-center justify-between'>
                    <button
                        type='button'
                        onClick={goPrev}
                        disabled={!hasPrev}
                        className='text-muted-foreground hover:bg-surface-2 hover:text-foreground cursor-pointer rounded-md px-3 py-1.5 text-sm font-medium transition-colors duration-[150ms] disabled:cursor-not-allowed disabled:opacity-40'
                    >
                        Previous
                    </button>
                    <span className='text-muted-foreground text-xs'>
                        {items.length} of {total}
                    </span>
                    <button
                        type='button'
                        onClick={goNext}
                        disabled={!hasNext}
                        className='text-muted-foreground hover:bg-surface-2 hover:text-foreground cursor-pointer rounded-md px-3 py-1.5 text-sm font-medium transition-colors duration-[150ms] disabled:cursor-not-allowed disabled:opacity-40'
                    >
                        Next
                    </button>
                </div>
            )}
        </div>
    )
}
