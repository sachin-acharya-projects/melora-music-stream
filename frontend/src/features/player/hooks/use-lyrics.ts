import { useQuery } from "@tanstack/react-query"

import { playerQueries } from "@/features/player/queries"

export function useLyrics(songId: string | null) {
    return useQuery({
        ...playerQueries.lyrics(songId),
        enabled: !!songId,
    })
}
