import { formatRelativeTime } from "@/features/notifications/lib/relative-time"
import type { Notification } from "@/features/notifications/types"
import { cn } from "@/shared/lib/cn"
import { BellRing } from "lucide-react"

interface NotificationItemProps {
    notification: Notification
    onOpen: (notification: Notification) => void
}

export function NotificationItem({ notification, onOpen }: NotificationItemProps) {
    const unread = !notification.is_read
    return (
        <button
            type='button'
            onClick={() => onOpen(notification)}
            disabled={!notification.data?.artist_slug}
            className={cn(
                "bg-surface hover:border-brand-200 focus-visible:ring-ring flex w-full cursor-pointer items-start gap-3 rounded-2xl border p-4 text-left shadow-sm transition-all focus-visible:ring-2 focus-visible:outline-none disabled:cursor-default dark:border-white/10",
                unread ? "border-brand-200 dark:border-brand-900" : "opacity-60",
            )}
        >
            <div
                className={cn(
                    "mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full",
                    unread
                        ? "bg-primary text-white"
                        : "bg-ink-100 text-ink-400 dark:bg-white/10 dark:text-neutral-500",
                )}
            >
                <BellRing className='h-4 w-4' aria-hidden />
            </div>
            <div className='min-w-0 flex-1'>
                <div className='flex items-center justify-between gap-2'>
                    <p className='truncate text-sm font-semibold dark:text-white'>
                        {notification.title}
                    </p>
                    <span className='text-ink-400 shrink-0 text-xs'>
                        {formatRelativeTime(notification.created_at)}
                    </span>
                </div>
                {notification.message && (
                    <p className='text-fg-muted mt-0.5 line-clamp-2 text-sm'>
                        {notification.message}
                    </p>
                )}
            </div>
            {unread && (
                <span className='bg-primary mt-1.5 h-2 w-2 shrink-0 rounded-full'>
                    <span className='sr-only'>Unread</span>
                </span>
            )}
        </button>
    )
}
