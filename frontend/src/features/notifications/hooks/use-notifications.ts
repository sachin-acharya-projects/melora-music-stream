import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { notificationsService } from "@/features/notifications/api"
import { notificationsKeys, notificationsQueries } from "@/features/notifications/queries"
import type { NotificationEventSettings } from "@/features/notifications/types"

export function useNotifications(offset = 0) {
    return useQuery({
        ...notificationsQueries.list(offset),
        placeholderData: (previous) => previous,
    })
}

export function useUnreadCount() {
    return useQuery(notificationsQueries.unreadCount())
}

export function useNotificationSettings() {
    return useQuery(notificationsQueries.settings())
}

function useInvalidateNotifications() {
    const queryClient = useQueryClient()
    return () => {
        void queryClient.invalidateQueries({ queryKey: notificationsKeys.all })
    }
}

export function useMarkNotificationRead() {
    const invalidate = useInvalidateNotifications()
    return useMutation({
        mutationFn: (id: string) => notificationsService.markRead(id),
        onSuccess: invalidate,
    })
}

export function useMarkAllNotificationsRead() {
    const invalidate = useInvalidateNotifications()
    return useMutation({
        mutationFn: () => notificationsService.markAllRead(),
        onSuccess: invalidate,
    })
}

export function useUpdateNotificationSettings() {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: (settings: Partial<Record<string, Partial<Record<string, boolean>>>>) =>
            notificationsService.updateSettings(settings),
        onSuccess: (data: NotificationEventSettings) => {
            queryClient.setQueryData(notificationsQueries.settings().queryKey, data)
        },
    })
}
