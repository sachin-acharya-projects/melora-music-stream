import { queryOptions } from "@tanstack/react-query"

import { searchApi, searchHistoryApi } from "@/features/search/api"

/** Query keys owned by the search feature (`["search"]` and `["search-history"]` roots). */
export const searchKeys = {
    all: ["search"] as const,
    results: (query: string) => [...searchKeys.all, query] as const,
    suggestions: (query: string) => [...searchKeys.all, "suggestions", query] as const,
    historyAll: ["search-history"] as const,
    history: (limit: number) => [...searchKeys.historyAll, limit] as const,
}

export const searchQueries = {
    results: (query: string) =>
        queryOptions({
            queryKey: searchKeys.results(query),
            queryFn: () => searchApi.search(query),
            staleTime: 0,
        }),
    suggestions: (query: string) =>
        queryOptions({
            queryKey: searchKeys.suggestions(query),
            queryFn: () => searchApi.getSearchSuggestions(query),
            staleTime: 60_000,
        }),
    history: (limit: number) =>
        queryOptions({
            queryKey: searchKeys.history(limit),
            queryFn: () => searchHistoryApi.getRecent(limit),
        }),
}
