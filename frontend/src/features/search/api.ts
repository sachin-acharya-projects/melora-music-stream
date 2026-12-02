import type { SearchHistoryEntry, SearchResults } from "@/features/search/types"
import type { Song } from "@/shared/types"
import { ENDPOINTS } from "@/shared/api/endpoints"
import { http } from "@/shared/api/http"

const EMPTY_SEARCH: SearchResults = {
    top_result: null,
    artists: [],
    songs: [],
    albums: [],
    playlists: [],
    videos: [],
    cached: false,
}

export const searchApi = {
    search: async (q: string): Promise<SearchResults> => {
        if (!q) return { ...EMPTY_SEARCH }
        const { data, headers } = await http.get<SearchResults>(ENDPOINTS.SEARCH, {
            params: { q },
        })
        return {
            ...data,
            cached: headers["x-cache-status"] === "HIT",
        }
    },

    getSearchSuggestions: async (q: string): Promise<string[]> => {
        if (!q.trim()) return []
        const { data } = await http.get<string[]>(ENDPOINTS.SEARCH_SUGGESTIONS, {
            params: { q },
        })
        return data
    },

    getSearchTracks: async (playlistId: string): Promise<Song[]> => {
        const { data } = await http.get<Song[]>(ENDPOINTS.SEARCH_TRACKS, {
            params: { playlist_id: playlistId },
        })
        return data
    },

    invalidateCache: async (scope: "search" | "stream", key: string): Promise<void> => {
        await http.post(ENDPOINTS.CACHE.INVALIDATE, { scope, key })
    },
}

export const searchHistoryApi = {
    getRecent: async (limit: number = 10): Promise<SearchHistoryEntry[]> => {
        const { data } = await http.get<SearchHistoryEntry[]>(
            ENDPOINTS.SEARCH_HISTORY.BASE,
            { params: { limit } },
        )
        return data
    },

    deleteEntry: async (entryId: string): Promise<void> => {
        await http.delete(`${ENDPOINTS.SEARCH_HISTORY.BASE}/${entryId}`)
    },

    clear: async (): Promise<void> => {
        await http.delete(ENDPOINTS.SEARCH_HISTORY.BASE)
    },
}
