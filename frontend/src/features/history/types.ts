import type { StatSong } from "@/features/stats/types"

export interface HistoryItem {
    id: string
    played_at: string | null
    play_duration: number | null
    context_playlist_id: string | null
    song: StatSong | null
}

export interface HistoryListResponse {
    total: number
    items: HistoryItem[]
}
