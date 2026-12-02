import type { LyricsResponse } from "@/features/player/types"
import type { Song } from "@/shared/types"
import { ENDPOINTS } from "@/shared/api/endpoints"
import { http } from "@/shared/api/http"
import { API_LIMITS } from "@/shared/lib/constants"

export interface UserState {
    last_song_id: string | null
    current_queue: Song[]
    recent_songs: Song[]
    last_playlist_id: string | null
}

export const playerApi = {
    getRelatedSongs: async (
        songId: string,
        limit: number = API_LIMITS.RELATED_SONGS,
    ): Promise<Song[]> => {
        const { data } = await http.get<Song[]>(ENDPOINTS.RELATED_SONGS(songId), {
            params: { limit },
        })
        return data
    },

    getLyrics: async (songId: string): Promise<LyricsResponse> => {
        const { data } = await http.get<LyricsResponse>(ENDPOINTS.LYRICS(songId))
        return data
    },

    getStreamUrl: async (videoId: string) => {
        const { data } = await http.get<{ url: string; title: string; thumbnail: string }>(
            ENDPOINTS.STREAM(videoId),
        )
        return data
    },

    /** Ask the backend to drop a cached (possibly expired) stream URL. */
    invalidateStreamCache: async (videoId: string): Promise<void> => {
        await http.post(ENDPOINTS.CACHE.INVALIDATE, { scope: "stream", key: videoId })
    },

    getState: async (): Promise<UserState> => {
        const { data } = await http.get<UserState>(ENDPOINTS.STATE)
        return data
    },

    updateState: async (state: Partial<UserState>): Promise<void> => {
        await http.post(ENDPOINTS.STATE, state)
    },
}
