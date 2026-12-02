export interface Song {
    id: string
    title: string
    uploader: string
    thumbnail: string
    duration: number
    created_at: string
}

export interface ArtistSong {
    id: string
    title: string
    uploader: string
    thumbnail: string
    duration: number
    created_at: string | null
    played_at?: string | null
}
