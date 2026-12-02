import type { Song } from "@/shared/types"

export type SearchResultType = "song" | "video" | "artist" | "album" | "playlist"

export interface SearchArtistItem {
    id: string | null
    name: string
    thumbnail: string
}

export interface SearchAlbumItem {
    id: string | null
    title: string
    artists: string[]
    year: number | null
    thumbnail: string
    audio_playlist_id: string | null
}

export interface SearchPlaylistItem {
    id: string | null
    title: string
    thumbnail: string
    song_count: number | null
}

export interface SearchTopResult {
    type: SearchResultType
    id?: string
    name?: string
    title?: string
    uploader?: string
    thumbnail?: string
    duration?: number
    artists?: string[]
    year?: number | null
    audio_playlist_id?: string | null
}

export interface SearchResults {
    top_result: SearchTopResult | null
    artists: SearchArtistItem[]
    songs: Song[]
    albums: SearchAlbumItem[]
    playlists: SearchPlaylistItem[]
    videos: Song[]
    cached: boolean
}

export interface SearchHistoryEntry {
    id: string
    user_id: string
    query: string
    searched_at: string
    created_at: string
    updated_at: string
}
