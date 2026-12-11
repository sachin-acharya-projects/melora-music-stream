export interface StatSong {
    id: string
    title: string | null
    uploader: string | null
    thumbnail: string | null
    duration: number | null
}

export interface DayPlays {
    date: string
    plays: number
}

export interface TopSongStat {
    count: number
    song: StatSong
}

export interface TopArtistStat {
    name: string
    plays: number
}

export interface GenreStat {
    name: string
    plays: number
}

export interface StatsData {
    total_plays: number
    total_play_time: number
    plays_last_30_days: DayPlays[]
    top_songs: TopSongStat[]
    top_artists: TopArtistStat[]
    genres: GenreStat[]
    cached: boolean
}
