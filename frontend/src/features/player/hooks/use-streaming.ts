import { useQuery } from "@tanstack/react-query"

import { playerApi } from "@/features/player/api"

export function useStreaming(videoId: string | undefined) {
    return useQuery({
        queryKey: ["stream", videoId],
        queryFn: () => (videoId ? playerApi.getStreamUrl(videoId) : null),
        enabled: !!videoId,
        staleTime: 1000 * 60 * 5, // 5 minutes
    })
}
