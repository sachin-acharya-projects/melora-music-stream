import {
    type CursorPage,
    type HistoryItem,
    type Page,
    type SearchHistoryEntry,
    type Song,
} from "@/types"
import { ENDPOINTS } from "@/utils/api/endpoints"
import { http } from "@/utils/api/http"
import { API_LIMITS } from "@/utils/constants"

export interface HistorySortOptions {
    page?: number
    size?: number
}

export const historyService = {
    record: async (song: Song, playDuration?: number): Promise<HistoryItem> => {
        const { data } = await http.post<HistoryItem>(ENDPOINTS.HISTORY.BASE, {
            song: {
                id: song.id,
                title: song.title,
                uploader: song.uploader,
                thumbnail: song.thumbnail,
                duration: song.duration,
            },
            play_duration: playDuration,
        })
        return data
    },

    updateDuration: async (entryId: string, playDuration: number): Promise<void> => {
        await http.patch(`${ENDPOINTS.HISTORY.BASE}${entryId}`, {
            play_duration: playDuration,
        })
    },

    getAll: async (options: HistorySortOptions = {}): Promise<Page<HistoryItem>> => {
        const { data } = await http.get<Page<HistoryItem>>(ENDPOINTS.HISTORY.BASE, {
            params: options,
        })
        return data
    },

    getRecent: async (limit: number = API_LIMITS.RECENT_HISTORY): Promise<HistoryItem[]> => {
        const { data } = await http.get<HistoryItem[]>(ENDPOINTS.HISTORY.RECENT, {
            params: { limit },
        })
        return data
    },

    getRecentlyPlayed: async (
        options: { size?: number; cursor?: string | null } = {},
    ): Promise<CursorPage<HistoryItem>> => {
        const { data } = await http.get<CursorPage<HistoryItem>>(
            ENDPOINTS.HISTORY.RECENTLY_PLAYED,
            { params: options },
        )
        return data
    },
}

export const searchHistoryService = {
    getRecent: async (limit: number = 10): Promise<SearchHistoryEntry[]> => {
        const { data } = await http.get<SearchHistoryEntry[]>(ENDPOINTS.SEARCH_HISTORY.BASE, {
            params: { limit },
        })
        return data
    },

    deleteEntry: async (entryId: string): Promise<void> => {
        await http.delete(`${ENDPOINTS.SEARCH_HISTORY.BASE}/${entryId}`)
    },

    clear: async (): Promise<void> => {
        await http.delete(ENDPOINTS.SEARCH_HISTORY.BASE)
    },
}
