import { useQuery } from "@tanstack/react-query"

import { playerQueries } from "@/features/player/queries"
import { API_LIMITS } from "@/shared/lib/constants"

export function useRelatedSongs(songId: string | null, limit: number = API_LIMITS.RELATED_SONGS) {
    return useQuery({
        ...playerQueries.relatedSongs(songId, limit),
        enabled: !!songId,
        placeholderData: (prev) => prev,
    })
}
