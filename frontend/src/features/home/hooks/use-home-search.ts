import { useQueryClient } from "@tanstack/react-query"
import { useEffect, useMemo, useState } from "react"
import { toast } from "react-toastify"

import {
    searchApi,
    searchKeys,
    useSearch,
    useSearchHistory,
    useSearchSuggestions,
} from "@/features/search"
import { useDebounce } from "@/shared/hooks/use-debounce"
import { MESSAGES } from "@/shared/lib/messages"

const SEARCH_DEBOUNCE_MS = 300

/**
 * Search box state for Home: typing is debounced, while an explicit submit
 * (Enter / picking a suggestion) searches immediately.
 */
export function useHomeSearch() {
    const [searchQuery, setSearchQuery] = useState("")
    const [submittedQuery, setSubmittedQuery] = useState<string | null>(null)
    const debounced = useDebounce(searchQuery, SEARCH_DEBOUNCE_MS)
    const activeQuery = submittedQuery === searchQuery ? searchQuery : debounced
    const queryClient = useQueryClient()

    const searchQueryResult = useSearch(activeQuery)

    // The backend records history while serving the search, so refresh it
    // once a response has actually arrived (cache hits don't record anything).
    const { dataUpdatedAt } = searchQueryResult
    useEffect(() => {
        if (dataUpdatedAt) void queryClient.invalidateQueries({ queryKey: searchKeys.historyAll })
    }, [dataUpdatedAt, queryClient])
    const { data: suggestions } = useSearchSuggestions(searchQuery)
    const { data: history } = useSearchHistory()
    const result = searchQueryResult.data

    const hasResults = useMemo(
        () =>
            !!result &&
            (result.top_result !== null ||
                result.artists.length > 0 ||
                result.songs.length > 0 ||
                result.albums.length > 0 ||
                result.playlists.length > 0 ||
                result.videos.length > 0),
        [result],
    )

    const submit = (q: string) => {
        setSearchQuery(q)
        setSubmittedQuery(q)
    }

    const refresh = async () => {
        try {
            await searchApi.invalidateCache("search", activeQuery)
            await searchQueryResult.refetch()
            toast.success("Search results refreshed")
        } catch {
            toast.error(MESSAGES.CACHE_REFRESH_FAILED)
        }
    }

    return {
        searchQuery,
        setSearchQuery,
        activeQuery,
        query: searchQueryResult,
        result,
        hasResults,
        suggestions,
        recentSearches: history?.map((entry) => entry.query) ?? [],
        submit,
        refresh,
    }
}
