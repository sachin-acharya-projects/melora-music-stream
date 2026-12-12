import { useMemo } from "react"

import { useDiscover } from "@/features/discover"
import { useRecentHistory } from "@/features/history"
import { historyItemToSong, uniqueSongs } from "@/features/home/lib/song-mappers"
import { useRecommendations } from "@/features/radio"
import { useTopSongs } from "@/features/stats"
import { withCreatedAt } from "@/shared/lib/playable"
import type { Song } from "@/shared/types"

const RECENT_LIMIT = 50
const TOP_SONGS_LIMIT = 100

/** The personalised and discovery rails shown on Home when not searching. */
export function useHomeFeed() {
    const recentQuery = useRecentHistory(RECENT_LIMIT)
    const recommendationsQuery = useRecommendations()
    const topSongsQuery = useTopSongs(TOP_SONGS_LIMIT)
    const discoverQuery = useDiscover()

    const recentSongs = useMemo(
        () =>
            (recentQuery.data ?? [])
                .map(historyItemToSong)
                .filter((song): song is Song => song !== null),
        [recentQuery.data],
    )
    const recommendedSongs = useMemo(
        () => (recommendationsQuery.data ?? []).map(withCreatedAt),
        [recommendationsQuery.data],
    )
    const topSongs = useMemo(
        () =>
            (topSongsQuery.data ?? []).flatMap((entry) => {
                const song = entry.song
                if (!song?.id) return []
                return [
                    {
                        id: song.id,
                        title: song.title ?? "",
                        uploader: song.uploader ?? "",
                        thumbnail: song.thumbnail ?? "",
                        duration: song.duration ?? 0,
                        created_at: "",
                    },
                ]
            }),
        [topSongsQuery.data],
    )
    const discover = discoverQuery.data
    const trendingSongs = useMemo(() => (discover?.top_songs ?? []).map(withCreatedAt), [discover])
    const newReleaseSongs = useMemo(() => uniqueSongs(discover?.new_releases ?? []), [discover])
    const moodSongs = useMemo(() => uniqueSongs(discover?.mood_playlists ?? []), [discover])

    const personalEmpty =
        recentSongs.length === 0 &&
        recommendedSongs.length === 0 &&
        topSongs.length === 0 &&
        !recentQuery.isLoading &&
        !recommendationsQuery.isLoading &&
        !topSongsQuery.isLoading

    return {
        recent: { query: recentQuery, songs: recentSongs },
        recommended: { query: recommendationsQuery, songs: recommendedSongs },
        top: { query: topSongsQuery, songs: topSongs },
        trending: { query: discoverQuery, songs: trendingSongs },
        newReleases: { query: discoverQuery, songs: newReleaseSongs },
        moods: { query: discoverQuery, songs: moodSongs },
        personalEmpty,
    }
}
