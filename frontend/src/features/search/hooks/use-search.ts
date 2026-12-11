import { useQuery } from "@tanstack/react-query"

import { searchApi } from "@/features/search/api"
import type { SearchResults } from "@/features/search/types"

export function useSearch(query: string) {
    return useQuery({
        queryKey: ["search", query],
        queryFn: () => searchApi.search(query),
        enabled: !!query,
        staleTime: 0,
    })
}

export function useSearchSuggestions(query: string) {
    return useQuery({
        queryKey: ["search", "suggestions", query],
        queryFn: () => searchApi.getSearchSuggestions(query),
        enabled: query.trim().length >= 2,
        staleTime: 60_000,
    })
}

export type { SearchResults }
