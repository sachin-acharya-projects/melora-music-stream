import { queryOptions } from "@tanstack/react-query"

import { playlistService, type PlaylistSortOptions } from "@/features/playlists/api"

/**
 * Query keys owned by the playlists feature. Several roots: `["playlists"]`
 * for collections, `["playlist", id, ...]` for one playlist, plus
 * options, preferences, collection sort, collaborators and user search.
 */
export const playlistsKeys = {
    all: ["playlists"] as const,
    list: (options: PlaylistSortOptions) => [...playlistsKeys.all, options] as const,
    discover: (limit: number, q: string | undefined) =>
        [...playlistsKeys.all, "discover", limit, q] as const,
    following: (q: string | undefined) => [...playlistsKeys.all, "following", q] as const,
    detail: (id: string | null) => ["playlist", id] as const,
    detailWithOptions: (id: string | null, options: PlaylistSortOptions) =>
        [...playlistsKeys.detail(id), options] as const,
    options: () => ["playlist-options"] as const,
    preferences: (playlistId: string) => ["playlist-preferences", playlistId] as const,
    collectionSort: () => ["playlist-collection-sort"] as const,
    collaborators: (playlistId: string | null) => ["collaborators", playlistId] as const,
    userSearch: (query: string) => ["user-search", query] as const,
}

export const playlistsQueries = {
    list: (options: PlaylistSortOptions) =>
        queryOptions({
            queryKey: playlistsKeys.list(options),
            queryFn: () => playlistService.getAll(options),
            staleTime: 5 * 60 * 1000,
        }),
    detail: (id: string | null, options: PlaylistSortOptions) =>
        queryOptions({
            queryKey: playlistsKeys.detailWithOptions(id, options),
            queryFn: () => (id ? playlistService.getById(id, options) : null),
        }),
    options: () =>
        queryOptions({
            queryKey: playlistsKeys.options(),
            queryFn: playlistService.getOptions,
            staleTime: 5 * 60 * 1000,
        }),
    discover: (limit: number, q: string | undefined) =>
        queryOptions({
            queryKey: playlistsKeys.discover(limit, q),
            queryFn: () => playlistService.getDiscover(limit, q),
        }),
    following: (q: string | undefined) =>
        queryOptions({
            queryKey: playlistsKeys.following(q),
            queryFn: () => playlistService.getFollowing(q),
        }),
    collaborators: (playlistId: string | null) =>
        queryOptions({
            queryKey: playlistsKeys.collaborators(playlistId),
            queryFn: () => (playlistId ? playlistService.getCollaborators(playlistId) : []),
        }),
    preferences: (playlistId: string) =>
        queryOptions({
            queryKey: playlistsKeys.preferences(playlistId),
            queryFn: () => playlistService.getPreferences(playlistId),
        }),
    collectionSort: () =>
        queryOptions({
            queryKey: playlistsKeys.collectionSort(),
            queryFn: playlistService.getCollectionSort,
            staleTime: Infinity,
        }),
    userSearch: (query: string) =>
        queryOptions({
            queryKey: playlistsKeys.userSearch(query),
            queryFn: () => playlistService.searchUsers(query),
        }),
}
