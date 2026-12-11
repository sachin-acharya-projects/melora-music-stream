import { infiniteQueryOptions, queryOptions } from "@tanstack/react-query"

import {
    artistService,
    type ArtistSortOptions,
    type FollowingFilterOptions,
} from "@/features/artists/api"
import { API_LIMITS } from "@/shared/lib/constants"

const ARTISTS_PAGE_SIZE = 50

/**
 * Query keys owned by the artists feature. Two roots: `["artists"]` for
 * collections and `["artist"]` for a single artist's data. Other features
 * invalidate via these.
 */
export const artistsKeys = {
    all: ["artists"] as const,
    list: (options: ArtistSortOptions) => [...artistsKeys.all, options] as const,
    following: (options: FollowingFilterOptions) =>
        [...artistsKeys.all, "following", options] as const,
    featured: () => [...artistsKeys.all, "featured"] as const,
    suggested: () => [...artistsKeys.all, "suggested"] as const,
    youtube: (query: string) => [...artistsKeys.all, "youtube", query] as const,
    detailAll: ["artist"] as const,
    detail: (slug: string | null) => [...artistsKeys.detailAll, slug] as const,
    songs: (slug: string | null) => [...artistsKeys.detail(slug), "songs"] as const,
    albums: (slug: string | null) => [...artistsKeys.detail(slug), "albums"] as const,
    recentlyPlayed: (slug: string | null, limit: number) =>
        [...artistsKeys.detail(slug), "recently-played", limit] as const,
}

export const artistsQueries = {
    list: (options: ArtistSortOptions) =>
        infiniteQueryOptions({
            queryKey: artistsKeys.list(options),
            queryFn: ({ pageParam }) =>
                artistService.getAll({ ...options, page: pageParam, page_size: ARTISTS_PAGE_SIZE }),
            initialPageParam: 1,
            getNextPageParam: (lastPage, allPages) => {
                const loadedCount = allPages.reduce((total, page) => total + page.items.length, 0)
                return loadedCount < lastPage.total ? allPages.length + 1 : undefined
            },
        }),
    following: (options: FollowingFilterOptions) =>
        queryOptions({
            queryKey: artistsKeys.following(options),
            queryFn: () => artistService.getFollowing(options),
        }),
    featured: () =>
        queryOptions({
            queryKey: artistsKeys.featured(),
            queryFn: () => artistService.getFeatured(),
        }),
    suggested: () =>
        infiniteQueryOptions({
            queryKey: artistsKeys.suggested(),
            queryFn: ({ pageParam }) =>
                artistService.getSuggested({
                    page: pageParam,
                    page_size: API_LIMITS.ARTIST_SUGGESTED_PAGE,
                }),
            initialPageParam: 1,
            getNextPageParam: (lastPage, allPages) => {
                if (lastPage.items.length < API_LIMITS.ARTIST_SUGGESTED_PAGE) return undefined
                return allPages.length + 1
            },
        }),
    songs: (slug: string | null) =>
        queryOptions({
            queryKey: artistsKeys.songs(slug),
            queryFn: () => (slug ? artistService.getSongs(slug) : null),
        }),
    detail: (slug: string | null) =>
        queryOptions({
            queryKey: artistsKeys.detail(slug),
            queryFn: () => (slug ? artistService.getBySlug(slug) : null),
        }),
    albums: (slug: string | null) =>
        queryOptions({
            queryKey: artistsKeys.albums(slug),
            queryFn: () => (slug ? artistService.getAlbums(slug) : null),
        }),
    recentlyPlayed: (slug: string | null, limit: number) =>
        queryOptions({
            queryKey: artistsKeys.recentlyPlayed(slug, limit),
            queryFn: () => (slug ? artistService.getRecentlyPlayed(slug, limit) : null),
        }),
    youtube: (query: string) =>
        queryOptions({
            queryKey: artistsKeys.youtube(query),
            queryFn: () => artistService.searchYouTube(query),
        }),
}
