import { queryOptions } from "@tanstack/react-query"

import { statsService } from "@/features/stats/api"

const STATS_STALE_TIME = 30 * 60 * 1000

/** Query keys owned by the stats feature. Other features invalidate via these. */
export const statsKeys = {
    all: ["stats"] as const,
    topSongs: (limit: number) => [...statsKeys.all, "top-songs", limit] as const,
}

export const statsQueries = {
    summary: () =>
        queryOptions({
            queryKey: statsKeys.all,
            queryFn: () => statsService.get(),
            staleTime: STATS_STALE_TIME,
        }),
    topSongs: (limit: number) =>
        queryOptions({
            queryKey: statsKeys.topSongs(limit),
            queryFn: () => statsService.getTopSongs(limit),
            staleTime: STATS_STALE_TIME,
        }),
}
