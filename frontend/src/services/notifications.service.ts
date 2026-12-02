import {
    type CursorPage,
    type Notification,
    type NotificationEventSettings,
    type NotificationListResponse,
} from "@/types"
import { ENDPOINTS } from "@/utils/api/endpoints"
import { http } from "@/utils/api/http"

export const notificationsService = {
    list: async (size: number = 20, cursor?: string | null): Promise<NotificationListResponse> => {
        const { data } = await http.get<CursorPage<Notification>>(ENDPOINTS.NOTIFICATIONS.BASE, {
            params: { size, cursor: cursor ?? undefined },
        })
        return {
            items: data.items ?? [],
            total: data.total ?? 0,
            unread_count: data.unread_count ?? 0,
            next_page: data.next_page ?? null,
            previous_page: data.previous_page ?? null,
        }
    },

    unreadCount: async (): Promise<number> => {
        const { data } = await http.get<{ unread_count: number }>(
            ENDPOINTS.NOTIFICATIONS.UNREAD_COUNT,
        )
        return data.unread_count
    },

    markRead: async (id: string): Promise<void> => {
        await http.post(ENDPOINTS.NOTIFICATIONS.READ(id))
    },

    markAllRead: async (): Promise<number> => {
        const { data } = await http.post<{ updated: number }>(ENDPOINTS.NOTIFICATIONS.READ_ALL)
        return data.updated
    },

    getSettings: async (): Promise<NotificationEventSettings> => {
        const { data } = await http.get<NotificationEventSettings>(ENDPOINTS.NOTIFICATIONS.SETTINGS)
        return data
    },

    updateSettings: async (
        settings: Partial<Record<string, Partial<Record<string, boolean>>>>,
    ): Promise<NotificationEventSettings> => {
        const { data } = await http.patch<NotificationEventSettings>(
            ENDPOINTS.NOTIFICATIONS.SETTINGS,
            settings,
        )
        return data
    },
}
