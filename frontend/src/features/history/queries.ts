import { queryOptions } from "@tanstack/react-query"

import { historyService } from "@/features/history/api"

export interface HistoryPageOptions {
    page?: number
    page_size?: number
}

/** Query keys owned by the history feature. */
export const historyKeys = {
    all: ["history"] as const,
    list: (options: HistoryPageOptions) => [...historyKeys.all, options] as const,
    recentlyPlayed: (options: HistoryPageOptions) =>
        [...historyKeys.all, "recently-played", options] as const,
    recent: (limit: number) => [...historyKeys.all, "recent", limit] as const,
}

export const historyQueries = {
    list: (options: HistoryPageOptions) =>
        queryOptions({
            queryKey: historyKeys.list(options),
            queryFn: () => historyService.getAll(options),
        }),
    recentlyPlayed: (options: HistoryPageOptions) =>
        queryOptions({
            queryKey: historyKeys.recentlyPlayed(options),
            queryFn: () => historyService.getRecentlyPlayed(options),
        }),
    recent: (limit: number) =>
        queryOptions({
            queryKey: historyKeys.recent(limit),
            queryFn: () => historyService.getRecent(limit),
            staleTime: 30 * 60 * 1000,
        }),
}
