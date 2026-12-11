import { useQuery } from "@tanstack/react-query"

import { playerQueries } from "@/features/player/queries"

export function useStreaming(videoId: string | undefined) {
    return useQuery({
        ...playerQueries.stream(videoId),
        enabled: !!videoId,
    })
}
