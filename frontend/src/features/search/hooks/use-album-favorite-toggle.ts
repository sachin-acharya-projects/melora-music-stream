import { useMemo } from "react"

import {
    toFavoritePayload,
    useAlbumFavorites,
    useFavoriteAlbum,
    useUnfavoriteAlbum,
} from "@/features/albums"
import type { SearchAlbumItem } from "@/features/search/types"

/** Which search albums are in "My Albums", and a toggle for them. */
export function useAlbumFavoriteToggle() {
    const { data: favoritesData } = useAlbumFavorites()
    const favoriteAlbum = useFavoriteAlbum()
    const unfavoriteAlbum = useUnfavoriteAlbum()
    const favoritedIds = useMemo(
        () => new Set((favoritesData ?? []).map((f) => f.album.browse_id)),
        [favoritesData],
    )
    const toggle = (album: SearchAlbumItem) => {
        const browseId = album.id
        if (!browseId) return
        if (favoritedIds.has(browseId)) unfavoriteAlbum.mutate(browseId)
        else favoriteAlbum.mutate({ browseId, payload: toFavoritePayload(album) })
    }
    return { favoritedIds, toggle }
}
