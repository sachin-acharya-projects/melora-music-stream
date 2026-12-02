import type { Artist, Song } from "@/shared/types"

export interface AdminArtist extends Artist {
    is_featured: boolean
    is_published: boolean
}

export interface AdminSong extends Omit<Song, "created_at"> {
    is_featured: boolean
    is_published: boolean
    created_at: string | null
}

export interface AdminUser {
    id: string
    email: string
    username: string
    display_name: string | null
    avatar_url: string | null
    role: string
    is_active: boolean
    is_super_admin: boolean
    created_at: string | null
}

export interface AdminDashboard {
    artists_total: number
    artists_published: number
    artists_hidden: number
    artists_featured: number
    songs_total: number
    songs_published: number
    songs_hidden: number
    songs_featured: number
    users_total: number
    active_users: number
    total_plays: number
    plays_last_30_days: number
}

export interface AdminListResponse<T> {
    total: number
    items: T[]
}

export interface BatchImportItemResult {
    input: string
    status: "imported" | "already_exists" | "failed"
    name?: string
    channel_id?: string
    message?: string
}

export interface BatchImportResponse {
    total: number
    imported: number
    already_exists: number
    failed: number
    items: BatchImportItemResult[]
}

export interface PlaylistImportResponse {
    total: number
    imported: number
    skipped_existing: number
    failed: number
}
