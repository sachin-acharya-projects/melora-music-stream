import { apiService } from "@/features/player/api"
import { useQuery } from "@tanstack/react-query"

export function useLyrics(songId: string | null) {
    return useQuery({
        queryKey: ["lyrics", songId],
        queryFn: () => (songId ? apiService.getLyrics(songId) : null),
        enabled: !!songId,
        staleTime: Infinity,
    })
}
