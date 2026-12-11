import { queryOptions } from "@tanstack/react-query"

import { albumService } from "@/features/albums/api"

/** Query keys owned by the albums feature. */
export const albumsKeys = {
    all: ["albums"] as const,
    favorites: () => [...albumsKeys.all, "favorites"] as const,
    detail: (browseId: string | null) => [...albumsKeys.all, "detail", browseId] as const,
}

export const albumsQueries = {
    favorites: () =>
        queryOptions({
            queryKey: albumsKeys.favorites(),
            queryFn: () => albumService.getFavorites(),
        }),
    detail: (browseId: string | null) =>
        queryOptions({
            queryKey: albumsKeys.detail(browseId),
            queryFn: () => albumService.getDetail(browseId!),
        }),
}
