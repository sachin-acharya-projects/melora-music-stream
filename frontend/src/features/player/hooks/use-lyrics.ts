import { useQuery } from "@tanstack/react-query"

import { playerApi } from "@/features/player/api"

export function useLyrics(songId: string | null) {
    return useQuery({
        queryKey: ["lyrics", songId],
        queryFn: () => (songId ? playerApi.getLyrics(songId) : null),
        enabled: !!songId,
        staleTime: Infinity,
    })
}
