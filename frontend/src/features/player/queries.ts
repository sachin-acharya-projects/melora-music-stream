import { queryOptions } from "@tanstack/react-query"

import { playerApi } from "@/features/player/api"

/** Query keys owned by the player feature (one root per resource). */
export const playerKeys = {
    lyrics: (songId: string | null) => ["lyrics", songId] as const,
    relatedSongs: (songId: string | null, limit: number) =>
        ["related-songs", songId, limit] as const,
    stream: (videoId: string | undefined) => ["stream", videoId] as const,
}

export const playerQueries = {
    lyrics: (songId: string | null) =>
        queryOptions({
            queryKey: playerKeys.lyrics(songId),
            queryFn: () => (songId ? playerApi.getLyrics(songId) : null),
            staleTime: Infinity,
        }),
    relatedSongs: (songId: string | null, limit: number) =>
        queryOptions({
            queryKey: playerKeys.relatedSongs(songId, limit),
            queryFn: () => (songId ? playerApi.getRelatedSongs(songId, limit) : []),
        }),
    stream: (videoId: string | undefined) =>
        queryOptions({
            queryKey: playerKeys.stream(videoId),
            queryFn: () => (videoId ? playerApi.getStreamUrl(videoId) : null),
            staleTime: 1000 * 60 * 5, // 5 minutes
        }),
}
