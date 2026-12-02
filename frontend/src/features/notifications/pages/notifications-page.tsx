import { NotificationItem } from "@/features/notifications/components/notification-item"
import {
    useMarkAllNotificationsRead,
    useNotifications,
} from "@/features/notifications/hooks/use-notifications"
import type { Notification } from "@/features/notifications/types"
import { useTitle } from "@/shared/hooks/use-title"
import { Container } from "@/shared/ui/container"
import { Pagination } from "@/shared/ui/pagination"
import { QueryState } from "@/shared/ui/query-state"
import { Bell, CheckCheck } from "lucide-react"
import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { toast } from "react-toastify"

const ITEMS_PER_PAGE = 20

export default function NotificationsPage() {
    useTitle("Notifications")
    const navigate = useNavigate()
    const [page, setPage] = useState(1)
    const notificationsQuery = useNotifications((page - 1) * ITEMS_PER_PAGE)
    const markAll = useMarkAllNotificationsRead()

    const data = notificationsQuery.data
    const items = data?.items ?? []
    const totalPages = Math.max(1, Math.ceil((data?.total ?? 0) / ITEMS_PER_PAGE))

    const handleOpen = (notification: Notification) => {
        const artistSlug = notification.data?.artist_slug
        if (artistSlug) navigate(`/artists/${encodeURIComponent(String(artistSlug))}`)
    }

    const handleMarkAll = () => {
        markAll.mutate(undefined, {
            onSuccess: (updated) => {
                if (updated > 0)
                    toast.success(`Marked ${updated} notification${updated === 1 ? "" : "s"} as read`)
            },
        })
    }

    return (
        <Container width='narrow'>
            <div className='mb-8 flex flex-wrap items-end justify-between gap-4'>
                <div>
                    <h1 className='text-3xl font-bold dark:text-white'>
                        <span className='text-primary'>Notifications</span>
                    </h1>
                    <p className='mt-1 text-sm text-fg-muted'>
                        New releases from the artists you follow
                    </p>
                </div>
                <button
                    type='button'
                    onClick={handleMarkAll}
                    disabled={markAll.isPending || (data?.unread_count ?? 0) === 0}
                    className='flex h-10 cursor-pointer items-center gap-2 rounded-xl border bg-surface px-4 text-sm font-medium transition-all hover:border-brand-200 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/10 dark:text-white'
                >
                    <CheckCheck className='h-4 w-4 text-primary' aria-hidden />
                    Mark all as read
                </button>
            </div>

            <QueryState
                query={{ ...notificationsQuery, isLoading: notificationsQuery.isLoading && !data }}
            >
                <div className='flex flex-col gap-2'>
                    {items.length === 0 ? (
                        <div className='flex flex-col items-center gap-3 rounded-2xl border border-ink-200 bg-surface px-6 py-16 shadow-sm dark:border-white/10'>
                            <Bell className='h-10 w-10 text-ink-300 dark:text-neutral-600' aria-hidden />
                            <p className='text-sm text-fg-muted'>
                                No notifications yet. Follow artists to get notified about their
                                releases.
                            </p>
                        </div>
                    ) : (
                        items.map((notification) => (
                            <NotificationItem
                                key={notification.id}
                                notification={notification}
                                onOpen={handleOpen}
                            />
                        ))
                    )}
                </div>
                <Pagination
                    page={page}
                    totalPages={totalPages}
                    onPageChange={setPage}
                    className='mt-6'
                />
            </QueryState>
        </Container>
    )
}
