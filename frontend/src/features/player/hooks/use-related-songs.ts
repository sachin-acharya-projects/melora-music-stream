import { useQuery } from "@tanstack/react-query"

import { playerApi } from "@/features/player/api"
import { API_LIMITS } from "@/shared/lib/constants"

export function useRelatedSongs(songId: string | null, limit: number = API_LIMITS.RELATED_SONGS) {
    return useQuery({
        queryKey: ["related-songs", songId, limit],
        queryFn: () => (songId ? playerApi.getRelatedSongs(songId, limit) : []),
        enabled: !!songId,
        placeholderData: (prev) => prev,
    })
}
