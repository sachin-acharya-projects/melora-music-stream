import type {
    CollaboratorRole,
    PlaylistCollaborator,
    PlaylistDetail,
    UserSearchResult,
} from "@/features/playlists/types"
import { ENDPOINTS } from "@/shared/api/endpoints"
import { http } from "@/shared/api/http"
import { API_LIMITS } from "@/shared/lib/constants"
import type { Playlist, PlaylistVisibility, Song } from "@/shared/types"

interface CollectionSort {
    sort_by: "name" | "created_at"
    order: "asc" | "desc"
}

export interface PlaylistSortOptions {
    sort_by?: "name" | "created_at" | "title" | "uploader" | "duration" | "position"
    order?: "asc" | "desc"
    q?: string
    page?: number
    page_size?: number
    membership?: "all" | "owned" | "collaborating"
}

export interface PlaylistPreferences {
    sort_by: "position" | "title" | "uploader" | "duration" | "created_at"
    sort_order: "asc" | "desc"
    is_paginated: boolean
    view_mode: "grid" | "list"
}

export interface PlaylistPreferencesUpdate {
    sort_by?: PlaylistPreferences["sort_by"]
    sort_order?: PlaylistPreferences["sort_order"]
    is_paginated?: boolean
    view_mode?: PlaylistPreferences["view_mode"]
}

export interface PlaylistUpdatePayload {
    name?: string
    description?: string | null
    visibility?: PlaylistVisibility
}

export interface PlaylistOption {
    id: string
    name: string
}

export const playlistService = {
    getAll: async (options: PlaylistSortOptions = {}): Promise<Playlist[]> => {
        const { data } = await http.get<Playlist[]>(ENDPOINTS.PLAYLISTS.BASE, { params: options })
        return data
    },

    getCollectionSort: async (): Promise<CollectionSort> => {
        const { data } = await http.get<CollectionSort>(ENDPOINTS.PLAYLISTS.COLLECTION_SORT)
        return data
    },
    updateCollectionSort: async (payload: CollectionSort): Promise<CollectionSort> => {
        const { data } = await http.patch<CollectionSort>(
            ENDPOINTS.PLAYLISTS.COLLECTION_SORT,
            payload,
        )
        return data
    },
    getPreferences: async (id: string): Promise<PlaylistPreferences> => {
        const { data } = await http.get<PlaylistPreferences>(ENDPOINTS.PLAYLISTS.PREFERENCES(id))
        return data
    },

    updatePreferences: async (
        id: string,
        payload: PlaylistPreferencesUpdate,
    ): Promise<PlaylistPreferences> => {
        const { data } = await http.patch<PlaylistPreferences>(
            ENDPOINTS.PLAYLISTS.PREFERENCES(id),
            payload,
        )
        return data
    },

    getOptions: async (): Promise<PlaylistOption[]> => {
        const { data } = await http.get<PlaylistOption[]>(ENDPOINTS.PLAYLISTS.OPTIONS)
        return data
    },

    getDiscover: async (
        limit: number = API_LIMITS.DISCOVER_PLAYLISTS,
        q?: string,
    ): Promise<Playlist[]> => {
        const { data } = await http.get<Playlist[]>(ENDPOINTS.PLAYLISTS.DISCOVER, {
            params: { limit, q },
        })
        return data
    },

    getFollowing: async (q?: string): Promise<Playlist[]> => {
        const { data } = await http.get<Playlist[]>(ENDPOINTS.PLAYLISTS.FOLLOWING, {
            params: { q },
        })
        return data
    },

    getById: async (id: string, options: PlaylistSortOptions = {}): Promise<PlaylistDetail> => {
        const { data } = await http.get<PlaylistDetail>(ENDPOINTS.PLAYLISTS.BY_ID(id), {
            params: options,
        })
        return data
    },

    create: async (
        name: string,
        description?: string,
        visibility?: PlaylistVisibility,
    ): Promise<Playlist> => {
        const { data } = await http.post<Playlist>(ENDPOINTS.PLAYLISTS.BASE, {
            name,
            description,
            visibility,
        })
        return data
    },

    rename: async (id: string, name: string): Promise<Playlist> => {
        const { data } = await http.patch<Playlist>(ENDPOINTS.PLAYLISTS.BY_ID(id), { name })
        return data
    },

    update: async (id: string, payload: PlaylistUpdatePayload): Promise<Playlist> => {
        const { data } = await http.patch<Playlist>(ENDPOINTS.PLAYLISTS.BY_ID(id), payload)
        return data
    },

    toggleFollow: async (
        id: string,
    ): Promise<{ is_following: boolean; follower_count: number }> => {
        const { data } = await http.post<{ is_following: boolean; follower_count: number }>(
            ENDPOINTS.PLAYLISTS.FOLLOW(id),
        )
        return data
    },

    toggleCollaborative: async (id: string): Promise<{ is_collaborative: boolean }> => {
        const { data } = await http.post<{ is_collaborative: boolean }>(
            ENDPOINTS.PLAYLISTS.COLLABORATIVE(id),
        )
        return data
    },

    getCollaborators: async (id: string): Promise<PlaylistCollaborator[]> => {
        const { data } = await http.get<PlaylistCollaborator[]>(
            ENDPOINTS.PLAYLISTS.COLLABORATORS(id),
        )
        return data
    },

    addCollaborator: async (id: string, userId: string, role: CollaboratorRole): Promise<void> => {
        await http.post(ENDPOINTS.PLAYLISTS.COLLABORATORS(id), { user_id: userId, role })
    },

    removeCollaborator: async (id: string, userId: string): Promise<void> => {
        await http.delete(ENDPOINTS.PLAYLISTS.COLLABORATOR(id, userId))
    },

    searchUsers: async (query: string): Promise<UserSearchResult[]> => {
        const { data } = await http.get<UserSearchResult[]>(ENDPOINTS.USERS.SEARCH(query))
        return data
    },

    delete: async (id: string): Promise<void> => {
        await http.delete(ENDPOINTS.PLAYLISTS.BY_ID(id))
    },

    addSong: async (playlistIdOrName: string, song: Song): Promise<void> => {
        await http.post(ENDPOINTS.PLAYLISTS.ADD_SONG(playlistIdOrName), song)
    },

    addSongsBulk: async (playlistIdOrName: string, songs: Song[]): Promise<void> => {
        await http.post(ENDPOINTS.PLAYLISTS.ADD_SONGS_BULK(playlistIdOrName), songs)
    },

    removeSong: async (playlistId: string, songId: string): Promise<void> => {
        await http.delete(ENDPOINTS.PLAYLISTS.REMOVE_SONG(playlistId, songId))
    },

    import: async (payload: { url: string; name?: string; id?: string }): Promise<void> => {
        await http.post(ENDPOINTS.PLAYLISTS.IMPORT, payload)
    },

    sync: async (playlistId: string): Promise<{ count: number }> => {
        const { data } = await http.post<{ count: number }>(ENDPOINTS.PLAYLISTS.SYNC(playlistId))
        return data
    },

    reorder: async (playlistId: string, songIds: string[]): Promise<void> => {
        await http.post(ENDPOINTS.PLAYLISTS.REORDER(playlistId), { song_ids: songIds })
    },

    createShareLink: async (playlistId: string): Promise<string> => {
        const { data } = await http.post<{ token: string }>(ENDPOINTS.PLAYLISTS.SHARE(playlistId))
        return data.token
    },

    revokeShareLink: async (playlistId: string): Promise<void> => {
        await http.delete(ENDPOINTS.PLAYLISTS.SHARE(playlistId))
    },

    getSharedPlaylist: async (token: string): Promise<Playlist> => {
        const { data } = await http.get<Playlist>(ENDPOINTS.PLAYLISTS.SHARED_BY_TOKEN(token))
        return data
    },
}
