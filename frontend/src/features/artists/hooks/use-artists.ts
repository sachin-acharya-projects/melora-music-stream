import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "react-toastify"

import {
    artistService,
    type ArtistSortOptions,
    type FollowingFilterOptions,
} from "@/features/artists/api"
import { artistsKeys, artistsQueries } from "@/features/artists/queries"
import { API_LIMITS } from "@/shared/lib/constants"
import { MESSAGES } from "@/shared/lib/messages"

export function useArtists(options: ArtistSortOptions = {}, enabled = true) {
    return useInfiniteQuery({
        ...artistsQueries.list(options),
        placeholderData: (previousData) => previousData,
        enabled,
    })
}

export function useFollowingArtists(options: FollowingFilterOptions = {}, enabled = true) {
    return useQuery({
        ...artistsQueries.following(options),
        enabled,
    })
}

export function useFeaturedArtists(enabled = true) {
    return useQuery({
        ...artistsQueries.featured(),
        enabled,
    })
}

export function useSuggestedArtists(enabled = true) {
    return useInfiniteQuery({
        ...artistsQueries.suggested(),
        enabled,
    })
}

export function useArtistSongs(slug: string | null) {
    return useQuery({
        ...artistsQueries.songs(slug),
        enabled: !!slug,
    })
}

export function useArtist(slug: string | null) {
    return useQuery({
        ...artistsQueries.detail(slug),
        enabled: !!slug,
    })
}

export function useArtistAlbums(slug: string | null) {
    return useQuery({
        ...artistsQueries.albums(slug),
        enabled: !!slug,
    })
}

export function useArtistRecentlyPlayed(
    slug: string | null,
    limit: number = API_LIMITS.ARTIST_RECENTLY_PLAYED,
) {
    return useQuery({
        ...artistsQueries.recentlyPlayed(slug, limit),
        enabled: !!slug,
    })
}

export function useYouTubeArtists(query: string, enabled = true) {
    return useQuery({
        ...artistsQueries.youtube(query),
        enabled: enabled && !!query.trim(),
    })
}

export function useImportYouTubeArtist() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: artistService.importYouTube,
        onSuccess: () => {
            void queryClient.invalidateQueries({ queryKey: artistsKeys.all })
        },
    })
}

export function useFollowArtist() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: artistService.toggleFollow,
        onSuccess: (result) => {
            void queryClient.invalidateQueries({ queryKey: artistsKeys.all })
            void queryClient.invalidateQueries({ queryKey: artistsKeys.detailAll })
            toast.success(result.is_following ? "Following artist" : "Unfollowed artist")
        },
        onError: () => toast.error(MESSAGES.FOLLOW_UPDATE_FAILED),
    })
}
