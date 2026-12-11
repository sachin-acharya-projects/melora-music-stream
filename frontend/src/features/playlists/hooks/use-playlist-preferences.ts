import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useState } from "react"
import { toast } from "react-toastify"

import { type PlaylistPreferences, playlistService } from "@/features/playlists/api"
import { playlistsQueries } from "@/features/playlists/queries"

export type PlaylistSongSortBy = PlaylistPreferences["sort_by"]
export type PlaylistViewMode = PlaylistPreferences["view_mode"]

/** Per-playlist sort / pagination / view preferences, loaded once and saved on change. */
export function usePlaylistPreferences(playlistId: string) {
    const queryClient = useQueryClient()
    const [sort, setSortState] = useState("position:asc")
    const [isPaginated, setIsPaginated] = useState(true)
    const [viewMode, setViewModeState] = useState<PlaylistViewMode>("grid")
    const [loadedFor, setLoadedFor] = useState<string | null>(null)

    const preferencesQuery = useQuery({
        ...playlistsQueries.preferences(playlistId),
        enabled: Boolean(playlistId),
    })
    const save = useMutation({
        mutationFn: (payload: Parameters<typeof playlistService.updatePreferences>[1]) =>
            playlistService.updatePreferences(playlistId, payload),
        onSuccess: (preferences) => {
            queryClient.setQueryData(playlistsQueries.preferences(playlistId).queryKey, preferences)
        },
        onError: () => toast.error("Failed to save playlist preferences"),
    })

    // Apply saved preferences once per playlist (state adjusted during render
    // instead of in an effect, so there is no extra render pass).
    if (preferencesQuery.data && loadedFor !== playlistId) {
        const preferences = preferencesQuery.data
        setLoadedFor(playlistId)
        setSortState(`${preferences.sort_by}:${preferences.sort_order}`)
        setIsPaginated(preferences.is_paginated)
        setViewModeState(preferences.view_mode)
    }

    const [sortBy, sortOrder] = sort.split(":") as [PlaylistSongSortBy, "asc" | "desc"]

    return {
        sort,
        sortBy,
        sortOrder,
        setSort: (value: string) => {
            setSortState(value)
            const [sort_by, sort_order] = value.split(":") as [PlaylistSongSortBy, "asc" | "desc"]
            save.mutate({ sort_by, sort_order })
        },
        isPaginated,
        togglePaginated: () => {
            const next = !isPaginated
            setIsPaginated(next)
            save.mutate({ is_paginated: next })
        },
        viewMode,
        setViewMode: (next: PlaylistViewMode) => {
            setViewModeState(next)
            save.mutate({ view_mode: next })
        },
    }
}
