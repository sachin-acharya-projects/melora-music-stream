import { apiService } from "@/features/player/api"
import { type Song } from "@/shared/types"
import { API_LIMITS } from "@/shared/lib/constants"
import { useQuery } from "@tanstack/react-query"

export function useRelatedSongs(songId: string | null, limit: number = API_LIMITS.RELATED_SONGS) {
    return useQuery({
        queryKey: ["related-songs", songId, limit],
        queryFn: () => (songId ? apiService.getRelatedSongs(songId, limit) : []),
        enabled: !!songId,
        placeholderData: (prev) => prev as Song[] | undefined,
    })
}
