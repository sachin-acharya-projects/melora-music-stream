import { http } from "@/services/http"
import type { Song, Playlist, Artist, Album, SearchResults, RadioSeed, Stats } from "@/types"

export type ListParams = {
    limit?: number
    offset?: number
    page?: number
    size?: number
    q?: string
}

export type Page<T> = { items: T[]; total: number; page: number; size: number; pages?: number }
export type CursorPage<T> = {
    items: T[]
    total: number
    next_page?: string | null
    previous_page?: string | null
    unread_count?: number
}

async function get<T>(url: string, params?: Record<string, unknown>): Promise<T> {
    const { data } = await http.get<T>(url, { params })
    return data
}

async function post<T>(url: string, body?: unknown): Promise<T> {
    const { data } = await http.post<T>(url, body)
    return data
}

async function patch<T>(url: string, body?: unknown): Promise<T> {
    const { data } = await http.patch<T>(url, body)
    return data
}

async function del<T>(url: string, body?: unknown): Promise<T> {
    const { data } = await http.delete<T>(url, { data: body })
    return data
}

/* ---------------- Search ---------------- */

export const searchApi = {
    query: (q: string) => get<SearchResults>(`/search?q=${encodeURIComponent(q)}`),
    suggestions: (q: string) => get<Song[]>(`/search/suggestions?q=${encodeURIComponent(q)}`),
    tracks: (playlistId: string) =>
        get<Song[]>(`/search/tracks?playlist_id=${encodeURIComponent(playlistId)}`),
    history: () => get<{ id: string; query: string; created_at?: string }[]>("/search/history"),
    clearHistory: () => del("/search/history"),
    deleteHistory: (id: string) => del(`/search/history/${id}`),
}

/* ---------------- Playlists ---------------- */

export const playlistsApi = {
    list: async (params?: ListParams): Promise<Playlist[]> => {
        const page = await get<Page<Playlist>>("/playlists/", {
            page: params?.page ?? 1,
            size: params?.limit ?? params?.size ?? 100,
            q: params?.q,
        })
        return page.items ?? []
    },
    discover: async (): Promise<Playlist[]> => {
        const page = await get<Page<Playlist>>("/playlists/discover", { page: 1, size: 100 })
        return page.items ?? []
    },
    following: async (): Promise<Playlist[]> => {
        const page = await get<Page<Playlist>>("/playlists/following", { page: 1, size: 100 })
        return page.items ?? []
    },
    options: () => get<{ id: string; name: string }[]>("/playlists/options"),
    shared: (token: string) => get<Playlist>(`/playlists/shared/${token}`),
    detail: (id: string, params?: { page?: number; page_size?: number }) =>
        get<Playlist>(`/playlists/${id}`, params as never),
    create: (name: string, description?: string, isPublic = false) =>
        post<Playlist>("/playlists/", { name, description, is_public: isPublic }),
    update: (id: string, body: Partial<Playlist>) => patch<Playlist>(`/playlists/${id}`, body),
    remove: (id: string) => del(`/playlists/${id}`),
    add: (id: string, song: Song) => post(`/playlists/${id}/add`, { song_id: song.id }),
    addBulk: (id: string, songs: Song[]) =>
        post(`/playlists/${id}/add-bulk`, { song_ids: songs.map((s) => s.id) }),
    removeSong: (id: string, songId: string) => del(`/playlists/${id}/songs/${songId}`),
    reorder: (id: string, songIds: string[]) =>
        post(`/playlists/${id}/reorder`, { song_ids: songIds }),
    import: (url: string) => post<Playlist>("/playlists/import", { url }),
    sync: (id: string) => post(`/playlists/${id}/sync`),
    share: (id: string) => post<{ token: string }>(`/playlists/${id}/share`),
    revokeShare: (id: string) => del(`/playlists/${id}/share`),
    follow: (id: string) => post(`/playlists/${id}/follow`),
}

/* ---------------- Artists ---------------- */

export const artistsApi = {
    list: async (params?: ListParams): Promise<Artist[]> => {
        const page = await get<Page<Artist>>("/artists/", {
            page: params?.page ?? 1,
            size: params?.limit ?? params?.size ?? 100,
            q: params?.q,
        })
        return page.items ?? []
    },
    featured: () =>
        get<{ sections: { key: string; items: Artist[] }[] } | Artist[]>("/artists/featured"),
    suggested: async (): Promise<Artist[]> => {
        const page = await get<Page<Artist>>("/artists/suggested", { page: 1, size: 50 })
        return page.items ?? []
    },
    following: async (): Promise<Artist[]> => {
        const page = await get<Page<Artist>>("/artists/following", { page: 1, size: 100 })
        return page.items ?? []
    },
    youtubeSearch: (q: string) =>
        get<{ id: string; name: string; thumbnail?: string }[]>(
            `/artists/youtube/search?q=${encodeURIComponent(q)}`,
        ),
    import: (channelId: string) =>
        post<Artist>("/artists/youtube/import", { channel_id: channelId }),
    detail: (slug: string) => get<Artist>(`/artists/${slug}`),
    songs: async (slug: string): Promise<Song[]> => {
        const page = await get<Page<Song>>(`/artists/${slug}/songs`, { page: 1, size: 100 })
        return page.items ?? []
    },
    albums: async (slug: string): Promise<Album[]> => {
        const res = await get<{ albums?: Album[] } | Page<Album>>(`/artists/${slug}/albums`, {
            page: 1,
            size: 100,
        })
        if (res && typeof res === "object" && "albums" in res) {
            return (res as { albums?: Album[] }).albums ?? []
        }
        return ((res as Page<Album>)?.items ?? []) as Album[]
    },
    recentlyPlayed: async (slug: string): Promise<Song[]> => {
        const page = await get<CursorPage<Song>>(`/artists/${slug}/recently-played`, { size: 50 })
        return page.items ?? []
    },
    follow: (id: string) => post(`/artists/${id}/follow`),
}

/* ---------------- Albums ---------------- */

export const albumsApi = {
    favorites: async (): Promise<Album[]> => {
        const page = await get<Page<{ album: Album; favorited_at?: string } | Album>>(
            "/albums/favorites",
            { page: 1, size: 100 },
        )
        return (page.items ?? []).map((f): Album => {
            const maybe = f as Partial<{ album: Album }> & Partial<Album>
            return maybe.album ?? (f as Album)
        })
    },
    favorite: (browseId: string) => post(`/albums/${browseId}/favorite`),
    unfavorite: (browseId: string) => del(`/albums/${browseId}/favorite`),
    detail: (browseId: string) => get<Album & { songs?: Song[] }>(`/albums/${browseId}`),
}

/* ---------------- Radio ---------------- */

export const radioApi = {
    genres: () => get<{ name: string }[]>("/radio/genres"),
    moods: () => get<{ name: string }[]>("/radio/moods"),
    seeds: () =>
        get<{ genres: string[]; top_artists: { id: string; name: string }[] }>("/radio/seeds"),
    generate: (seed: RadioSeed, count = 20) =>
        get<Song[]>(
            `/radio/?seed_type=${seed.type}&seed_value=${encodeURIComponent(
                seed.value,
            )}&count=${count}`,
        ),
}

/* ---------------- Discovery / recs ---------------- */

export const recommendationsApi = {
    list: (limit = 30) => get<Song[]>("/recommendations/", { limit }),
}

export type ReleasesResponse = { total: number; items: Song[] }

export const releasesApi = {
    list: (params?: ListParams) => get<ReleasesResponse>("/releases/", params as never),
}

export const discoverApi = {
    feed: (params?: {
        top_songs_limit?: number
        new_releases_limit?: number
        mood_playlists_limit?: number
    }) =>
        get<{
            top_songs?: Song[]
            new_releases?: Album[]
            mood_playlists?: Playlist[]
        }>("/discover/", params as never),
}

/* ---------------- History & Stats ---------------- */

export interface HistoryEntry {
    id: string
    played_at?: string | null
    play_duration?: number | null
    context_playlist_id?: string | null
    song: Song | null
}

export const historyApi = {
    list: async (params?: ListParams): Promise<HistoryEntry[]> => {
        const page = await get<Page<HistoryEntry>>("/history/", {
            page: params?.page ?? 1,
            size: params?.limit ?? params?.size ?? 50,
        })
        return page.items ?? []
    },
    recent: async (): Promise<HistoryEntry[]> => {
        const items = await get<HistoryEntry[]>("/history/recent", { limit: 50 })
        return items ?? []
    },
    recentlyPlayed: async (params?: { limit?: number }): Promise<HistoryEntry[]> => {
        const page = await get<CursorPage<HistoryEntry>>("/history/recently-played", {
            size: params?.limit ?? 50,
        })
        return page.items ?? []
    },
    stats: () => get("/history/stats"),
}

export const statsApi = {
    overview: () => get<Stats>("/stats/"),
    topArtists: async (): Promise<{ name: string; plays: number }[]> => {
        const page = await get<Page<{ name: string; plays: number }>>("/stats/top-artists", {
            page: 1,
            size: 50,
        })
        return page.items ?? []
    },
    topSongs: async (): Promise<{ count: number; song?: { title?: string; id?: string } }[]> => {
        const page = await get<Page<{ count: number; song?: { title?: string; id?: string } }>>(
            "/stats/top-songs",
            { page: 1, size: 50 },
        )
        return page.items ?? []
    },
    topGenres: async (): Promise<{ name: string; plays: number }[]> => {
        const page = await get<Page<{ name: string; plays: number }>>("/stats/genres", {
            page: 1,
            size: 50,
        })
        return page.items ?? []
    },
    recalculate: () => post("/stats/recalculate"),
}

/* ---------------- Notifications ---------------- */

export interface AppNotification {
    id: string
    title: string
    body?: string
    message?: string | null
    read: boolean
    is_read?: boolean
    created_at?: string
    type?: string
    data?: Record<string, unknown> | null
}

function normalizeNotification(n: AppNotification): AppNotification {
    return {
        ...n,
        read: n.read ?? n.is_read ?? false,
        body: n.body ?? n.message ?? undefined,
    }
}

export const notificationsApi = {
    list: async (): Promise<{ notifications: AppNotification[]; unread_count: number }> => {
        const page = await get<CursorPage<AppNotification>>("/notifications/", { size: 50 })
        return {
            notifications: (page.items ?? []).map(normalizeNotification),
            unread_count: page.unread_count ?? 0,
        }
    },
    unreadCount: () => get<{ unread_count: number }>("/notifications/unread-count"),
    markRead: (id: string) => post(`/notifications/${id}/read`),
    markAllRead: () => post("/notifications/read-all"),
    settings: () => get<Record<string, boolean>>("/notifications/settings"),
    updateSettings: (settings: Record<string, boolean>) =>
        patch("/notifications/settings", settings),
}
