import { queryOptions } from "@tanstack/react-query"

import { notificationsService } from "@/features/notifications/api"

const LIST_PAGE_SIZE = 20

/** Query keys owned by the notifications feature. */
export const notificationsKeys = {
    all: ["notifications"] as const,
    list: (offset: number) => [...notificationsKeys.all, offset] as const,
    unreadCount: () => [...notificationsKeys.all, "unread-count"] as const,
    settings: () => [...notificationsKeys.all, "settings"] as const,
}

export const notificationsQueries = {
    list: (offset: number) =>
        queryOptions({
            queryKey: notificationsKeys.list(offset),
            queryFn: () => notificationsService.list(LIST_PAGE_SIZE, offset),
            staleTime: 15 * 1000,
        }),
    unreadCount: () =>
        queryOptions({
            queryKey: notificationsKeys.unreadCount(),
            queryFn: () => notificationsService.unreadCount(),
            staleTime: 15 * 1000,
            refetchInterval: 60 * 1000,
        }),
    settings: () =>
        queryOptions({
            queryKey: notificationsKeys.settings(),
            queryFn: () => notificationsService.getSettings(),
            staleTime: 30 * 1000,
        }),
}
