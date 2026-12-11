import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "react-toastify"

import { type AlbumFavoritePayload, albumService } from "@/features/albums/api"
import { albumsKeys, albumsQueries } from "@/features/albums/queries"
import type { AlbumDetail, AlbumDetailResponse, FavoriteAlbum } from "@/features/albums/types"

export function useAlbumFavorites() {
    return useQuery(albumsQueries.favorites())
}

export function useAlbumDetail(browseId: string | null) {
    return useQuery({
        ...albumsQueries.detail(browseId),
        enabled: !!browseId,
    })
}

export function useFavoriteAlbum() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: ({ browseId, payload }: { browseId: string; payload?: AlbumFavoritePayload }) =>
            albumService.favorite(browseId, payload),
        onSuccess: () => {
            void queryClient.invalidateQueries({ queryKey: albumsKeys.all })
        },
        onError: () => toast.error("Failed to favorite album"),
    })
}

export function useUnfavoriteAlbum() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (browseId: string) => albumService.unfavorite(browseId),
        onSuccess: () => {
            void queryClient.invalidateQueries({ queryKey: albumsKeys.all })
        },
        onError: () => toast.error("Failed to remove album"),
    })
}

export type { AlbumDetail, AlbumDetailResponse, FavoriteAlbum }
