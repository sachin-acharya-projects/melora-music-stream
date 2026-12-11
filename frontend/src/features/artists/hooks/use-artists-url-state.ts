import { useNavigate, useSearchParams } from "react-router-dom"

import type { ArtistSortField, ArtistSortOptions } from "@/features/artists/api"
import {
    ARTISTS_TABS,
    type ArtistsTab,
    type SortOrder,
    VALID_SORT_FIELDS,
} from "@/features/artists/lib/artists-page-config"

/** Tab and sort of the artists page, persisted in the URL (?view, ?sort_by, ?order). */
export function useArtistsUrlState() {
    const navigate = useNavigate()
    const [searchParams, setSearchParams] = useSearchParams()

    const rawTab = searchParams.get("view") as ArtistsTab
    const tab: ArtistsTab = ARTISTS_TABS.includes(rawTab) ? rawTab : "browse"

    const rawSortBy = searchParams.get("sort_by") as ArtistSortField
    const sortBy: ArtistSortField = VALID_SORT_FIELDS.includes(rawSortBy)
        ? rawSortBy
        : "follower_count"
    const order: SortOrder = searchParams.get("order") === "asc" ? "asc" : "desc"
    const hasActiveSort = searchParams.has("sort_by") || searchParams.has("order")
    const sort: ArtistSortOptions = { sort_by: sortBy, order }

    const update = (mutate: (params: URLSearchParams) => void) =>
        setSearchParams(
            (prev) => {
                const params = new URLSearchParams(prev)
                mutate(params)
                return params
            },
            { replace: true },
        )

    return {
        tab,
        sortBy,
        order,
        sort,
        hasActiveSort,
        setTab: (next: ArtistsTab) =>
            update((params) => {
                if (next === "browse") params.delete("view")
                else params.set("view", next)
            }),
        setSort: (sort_by: ArtistSortField, nextOrder: SortOrder) =>
            update((params) => {
                params.set("sort_by", sort_by)
                params.set("order", nextOrder)
            }),
        toggleViewAll: () =>
            navigate(hasActiveSort ? "/artists" : "/artists?sort_by=follower_count&order=desc"),
    }
}
