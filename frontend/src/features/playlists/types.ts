import type { Playlist, Song } from "@/shared/types"

export interface PlaylistDetail extends Playlist {
    total: number
    total_songs: number
    total_duration: number
    songs: Song[]
}

export type CollaboratorRole = "viewer" | "editor"

export interface PlaylistCollaborator {
    user_id: string
    role: CollaboratorRole
    username: string | null
    display_name: string | null
    avatar_url: string | null
}

export interface UserSearchResult {
    id: string
    username: string
    display_name: string
    avatar_url: string | null
}
