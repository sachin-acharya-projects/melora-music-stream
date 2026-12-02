import type { StatsData, TopSongStat } from "@/features/stats/types"
import { ENDPOINTS } from "@/shared/api/endpoints"
import { http } from "@/shared/api/http"

export const statsService = {
    get: async (): Promise<StatsData> => {
        const { data } = await http.get<StatsData>(ENDPOINTS.STATS.BASE)
        return data
    },

    getTopSongs: async (limit: number = 10): Promise<TopSongStat[]> => {
        const { data } = await http.get<TopSongStat[]>(ENDPOINTS.STATS.TOP_SONGS, {
            params: { limit },
        })
        return data
    },

    recalculate: async (): Promise<StatsData> => {
        const { data } = await http.post<StatsData>(ENDPOINTS.STATS.RECALCULATE)
        return data
    },
}
