import { playlistService, type PlaylistSortOptions } from "@/features/playlists/api"
import {
    useDiscoverPlaylists,
    useFollowPlaylist,
    useFollowingPlaylists,
    usePlaylists,
} from "@/features/playlists/hooks/use-playlists"
import {
    VALID_TABS,
    type PlaylistMembership,
    type PlaylistsTab,
} from "@/features/playlists/lib/tabs"
import { useDebounce } from "@/shared/hooks/use-debounce"
import { useTitle } from "@/shared/hooks/use-title"
import { useQuery } from "@tanstack/react-query"
import { useState } from "react"
import { useSearchParams } from "react-router-dom"

const TITLES: Record<PlaylistsTab, string> = {
    mine: "My Playlists",
    discover: "Discover Playlists",
    following: "Followed Playlists",
}

/** URL-driven state of the playlists page: tab, membership, search, sort and data. */
export function usePlaylistsPage() {
    const [searchParams, setSearchParams] = useSearchParams()
    const [sortOverride, setSortOverride] = useState<PlaylistSortOptions | null>(null)
    const [query, setQuery] = useState("")
    const debouncedQuery = useDebounce(query, 250)
    const membership = (searchParams.get("membership") ?? "all") as PlaylistMembership
    const rawTab = searchParams.get("view")
    const tab: PlaylistsTab = VALID_TABS.includes(rawTab as PlaylistsTab)
        ? (rawTab as PlaylistsTab)
        : "mine"
    useTitle(TITLES[tab])

    // The saved collection sort seeds the sort until the user picks another one.
    const savedSort = useQuery({
        queryKey: ["playlist-collection-sort"],
        queryFn: playlistService.getCollectionSort,
        staleTime: Infinity,
    })
    const sort: PlaylistSortOptions = sortOverride ??
        savedSort.data ?? { sort_by: "created_at", order: "desc" }

    const q = debouncedQuery || undefined
    const mine = usePlaylists({ ...sort, q, membership })
    const discover = useDiscoverPlaylists(50, tab === "discover", q)
    const following = useFollowingPlaylists(tab === "following", q)
    const follow = useFollowPlaylist()

    const updateParam = (key: string, value: string | null) =>
        setSearchParams(
            (prev) => {
                const params = new URLSearchParams(prev)
                if (value === null) params.delete(key)
                else params.set(key, value)
                return params
            },
            { replace: true },
        )

    const activePlaylistId = searchParams.get("playlist")
    const activePlaylist =
        mine.playlists.find((p) => p.id === activePlaylistId) ??
        discover.data?.find((p) => p.id === activePlaylistId) ??
        following.data?.find((p) => p.id === activePlaylistId)

    const active =
        tab === "discover"
            ? {
                  isLoading: discover.isLoading,
                  isError: discover.isError,
                  refetch: discover.refetch,
              }
            : tab === "following"
              ? {
                    isLoading: following.isLoading,
                    isError: following.isError,
                    refetch: following.refetch,
                }
              : { isLoading: mine.isLoading, isError: mine.isError, refetch: mine.refetch }

    return {
        tab,
        setTab: (next: PlaylistsTab) => updateParam("view", next === "mine" ? null : next),
        membership,
        setMembership: (next: PlaylistMembership) =>
            updateParam("membership", next === "all" ? null : next),
        query,
        setQuery,
        sort,
        changeSort: (next: PlaylistSortOptions) => {
            setSortOverride(next)
            playlistService
                .updateCollectionSort({
                    sort_by: next.sort_by as "name" | "created_at",
                    order: next.order as "asc" | "desc",
                })
                .catch(() => {})
        },
        activePlaylistId,
        activePlaylist,
        active: { ...active, refetch: () => void active.refetch() },
        visible:
            tab === "discover"
                ? (discover.data ?? [])
                : tab === "following"
                  ? (following.data ?? [])
                  : mine.playlists,
        follow,
    }
}
