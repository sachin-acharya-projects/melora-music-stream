import {
    type Page,
    type StatsData,
    type TopArtistStat,
    type TopSongStat,
    type GenreStat,
} from "@/types"
import { ENDPOINTS } from "@/utils/api/endpoints"
import { http } from "@/utils/api/http"

export const statsService = {
    get: async (): Promise<StatsData> => {
        const { data } = await http.get<StatsData>(ENDPOINTS.STATS.BASE)
        return data
    },

    getTopArtists: async (size: number = 50): Promise<TopArtistStat[]> => {
        const { data } = await http.get<Page<TopArtistStat>>(ENDPOINTS.STATS.TOP_ARTISTS, {
            params: { page: 1, size },
        })
        return data.items ?? []
    },

    getTopSongs: async (size: number = 50): Promise<TopSongStat[]> => {
        const { data } = await http.get<Page<TopSongStat>>(ENDPOINTS.STATS.TOP_SONGS, {
            params: { page: 1, size },
        })
        return data.items ?? []
    },

    getGenres: async (size: number = 50): Promise<GenreStat[]> => {
        const { data } = await http.get<Page<GenreStat>>(ENDPOINTS.STATS.GENRES, {
            params: { page: 1, size },
        })
        return data.items ?? []
    },

    recalculate: async (): Promise<StatsData> => {
        const { data } = await http.post<StatsData>(ENDPOINTS.STATS.RECALCULATE)
        return data
    },
}
