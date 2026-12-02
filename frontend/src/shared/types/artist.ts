export interface ArtistMoreInfo {
    description: string
    subscribers: number | null
    view_count: number | null
    video_count: number | null
    country: string | null
    is_verified: boolean | null
    handle: string | null
    channel_url: string | null
    links: string[]
}

export interface Artist {
    id: string
    name: string
    slug: string
    thumbnail_url: string | null
    bio: string | null
    genres: string[]
    monthly_listeners: number | null
    follower_count: number
    subscribers?: number | null
    is_following: boolean
    is_enriched: boolean
    is_from_youtube: boolean
    is_external?: boolean
    channel_id?: string | null
    play_count?: number
    reason?: string
    more_info?: ArtistMoreInfo | null
}
