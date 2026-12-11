import { queryOptions } from "@tanstack/react-query"

import { discoverService } from "@/features/discover/api"

/** Query keys owned by the discover feature. */
export const discoverKeys = {
    all: ["discover"] as const,
    feed: () => [...discoverKeys.all, "feed"] as const,
}

export const discoverQueries = {
    feed: () =>
        queryOptions({
            queryKey: discoverKeys.feed(),
            queryFn: () => discoverService.getFeed(),
            staleTime: 30 * 60 * 1000,
        }),
}
