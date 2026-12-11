import type { Song } from "@/shared/types"

export type PlaylistVisibility = "public" | "private"

export interface Playlist {
    id: string
    name: string
    created_at: string
    songs?: Song[]
    song_count?: number
    total_duration?: number
    thumbnails?: string[]
    visibility?: PlaylistVisibility
    description?: string | null
    cover_image_url?: string | null
    source_url?: string | null
    follower_count?: number
    is_owner?: boolean
    is_following?: boolean
    is_collaborative?: boolean
    is_editor?: boolean
}
