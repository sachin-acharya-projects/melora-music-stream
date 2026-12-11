import { useQuery } from "@tanstack/react-query"

import { searchQueries } from "@/features/search/queries"
import type { SearchResults } from "@/features/search/types"

export function useSearch(query: string) {
    return useQuery({
        ...searchQueries.results(query),
        enabled: !!query,
    })
}

export function useSearchSuggestions(query: string) {
    return useQuery({
        ...searchQueries.suggestions(query),
        enabled: query.trim().length >= 2,
    })
}

export type { SearchResults }
