import {
    type Artist,
    type ArtistAlbumsResponse,
    type ArtistDetail,
    type ArtistFeaturedResponse,
    type ArtistListResponse,
    type ArtistSong,
    type ArtistSuggestedResponse,
    type YouTubeArtistSearchResponse,
} from "@/types"
import { ENDPOINTS } from "@/utils/api/endpoints"
import { http } from "@/utils/api/http"
import { API_LIMITS } from "@/utils/constants"

export type ArtistSortField =
    "name" | "follower_count" | "monthly_listeners" | "created_at" | "plays"

export interface ArtistSortOptions {
    search?: string
    sort_by?: ArtistSortField
    order?: "asc" | "desc"
    page?: number
    size?: number
    page_size?: number
    source?: "youtube"
}

export interface FollowingFilterOptions {
    search?: string
    source?: "youtube" | "platform"
}

export const artistService = {
    getAll: async (options: ArtistSortOptions = {}): Promise<ArtistListResponse> => {
        const { data } = await http.get<ArtistListResponse>(ENDPOINTS.ARTISTS.BASE, {
            params: options,
        })
        return data
    },

    getFollowing: async (options: FollowingFilterOptions = {}): Promise<Artist[]> => {
        const { data } = await http.get<{ items?: Artist[] } | Artist[]>(
            ENDPOINTS.ARTISTS.FOLLOWING,
            { params: { page: 1, size: 100, ...options } },
        )
        if (Array.isArray(data)) return data
        return data.items ?? []
    },

    getFeatured: async (): Promise<ArtistFeaturedResponse> => {
        const { data } = await http.get<ArtistFeaturedResponse>(ENDPOINTS.ARTISTS.FEATURED)
        return data
    },

    getSuggested: async (options: {
        page: number
        size?: number
        page_size?: number
    }): Promise<ArtistSuggestedResponse> => {
        const { page_size, ...rest } = options
        const { data } = await http.get<ArtistSuggestedResponse>(ENDPOINTS.ARTISTS.SUGGESTED, {
            params: { ...rest, size: rest.size ?? page_size },
        })
        return data
    },

    getBySlug: async (slug: string): Promise<ArtistDetail> => {
        const { data } = await http.get<ArtistDetail>(ENDPOINTS.ARTISTS.BY_SLUG(slug))
        return data
    },

    getSongs: async (slug: string): Promise<ArtistSong[]> => {
        const { data } = await http.get<{ items?: ArtistSong[] } | ArtistSong[]>(
            ENDPOINTS.ARTISTS.SONGS(slug),
            { params: { page: 1, size: 100 } },
        )
        if (Array.isArray(data)) return data
        return data.items ?? []
    },

    getAlbums: async (slug: string): Promise<ArtistAlbumsResponse> => {
        const { data } = await http.get<ArtistAlbumsResponse>(ENDPOINTS.ARTISTS.ALBUMS(slug), {
            params: { page: 1, size: 100 },
        })
        return data
    },

    getRecentlyPlayed: async (
        slug: string,
        limit: number = API_LIMITS.ARTIST_RECENTLY_PLAYED,
    ): Promise<ArtistSong[]> => {
        const { data } = await http.get<{ items?: ArtistSong[] }>(
            ENDPOINTS.ARTISTS.RECENTLY_PLAYED(slug),
            { params: { size: limit } },
        )
        return data.items ?? []
    },

    searchYouTube: async (
        query: string,
        limit: number = API_LIMITS.YOUTUBE_SEARCH,
    ): Promise<YouTubeArtistSearchResponse> => {
        const { data } = await http.get<YouTubeArtistSearchResponse>(
            ENDPOINTS.ARTISTS.YOUTUBE_SEARCH,
            { params: { q: query, limit } },
        )
        return data
    },

    importYouTube: async (artist: {
        channel_id: string
        name: string
        thumbnail: string | null
    }): Promise<{ slug: string; id: string }> => {
        const { data } = await http.post<{ slug: string; id: string }>(
            ENDPOINTS.ARTISTS.YOUTUBE_IMPORT,
            artist,
        )
        return data
    },

    toggleFollow: async (
        artistId: string,
    ): Promise<{ is_following: boolean; follower_count: number }> => {
        const { data } = await http.post<{ is_following: boolean; follower_count: number }>(
            ENDPOINTS.ARTISTS.FOLLOW(artistId),
        )
        return data
    },
}
