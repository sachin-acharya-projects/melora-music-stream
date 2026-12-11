import type { Artist, ArtistSong } from "@/shared/types"

export interface ArtistDetail extends Artist {
    songs: ArtistSong[]
}

export interface ArtistAlbum {
    id: string | null
    name: string
    cover_image_url: string | null
    songs: ArtistSong[]
}

export interface ArtistListResponse {
    total: number
    items: Artist[]
}

export interface FeaturedArtistSection {
    key: "suggested" | "popular" | "top" | "most_followed" | "recent"
    title: string
    items: Artist[]
}

export interface ArtistFeaturedResponse {
    sections: FeaturedArtistSection[]
}

export interface ArtistSuggestedResponse {
    items: Artist[]
    total: number
}

export interface ArtistAlbumsResponse {
    albums: ArtistAlbum[]
}

export interface YouTubeArtist {
    channel_id: string
    name: string
    thumbnail: string
    subscribers: number | null
    url: string
    is_in_library: boolean
    artist_slug?: string | null
}

export interface YouTubeArtistSearchResponse {
    total: number
    items: YouTubeArtist[]
}
