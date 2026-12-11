import { useState } from "react"

import { useDebounce } from "@/shared/hooks/use-debounce"

export const ADMIN_PAGE_SIZE = 50
const SEARCH_DEBOUNCE_MS = 250

/** Search + page state shared by the admin list pages (search resets to page 1). */
export function useAdminListState() {
    const [query, setQueryState] = useState("")
    const [page, setPage] = useState(1)
    const debouncedQuery = useDebounce(query, SEARCH_DEBOUNCE_MS)

    const setQuery = (value: string) => {
        setQueryState(value)
        setPage(1)
    }

    /** Wraps a filter setter so changing the filter goes back to page 1. */
    const resetting =
        <T>(setter: (value: T) => void) =>
        (value: T) => {
            setter(value)
            setPage(1)
        }

    const totalPages = (total: number | undefined) =>
        Math.max(1, Math.ceil((total ?? 0) / ADMIN_PAGE_SIZE))

    return { query, setQuery, debouncedQuery, page, setPage, resetting, totalPages }
}
