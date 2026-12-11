import { useState } from "react"

import { useArtistImport } from "@/features/artists/hooks/use-artist-import"
import {
    useArtists,
    useFeaturedArtists,
    useFollowArtist,
    useFollowingArtists,
    useYouTubeArtists,
} from "@/features/artists/hooks/use-artists"
import { useArtistsUrlState } from "@/features/artists/hooks/use-artists-url-state"
import type { FollowingSource } from "@/features/artists/lib/artists-page-config"
import { useDebounce } from "@/shared/hooks/use-debounce"
import type { Artist } from "@/shared/types"

/** Controller for the artists page: URL state, search, the three tabs' queries. */
export function useArtistsPage() {
    const url = useArtistsUrlState()
    const [query, setQuery] = useState("")
    const debouncedQuery = useDebounce(query, 250)
    const [followingSource, setFollowingSource] = useState<FollowingSource>("all")
    const { tab, hasActiveSort, sort } = url

    const isFiltering = query.trim().length > 0
    const showFeatured = tab === "browse" && !isFiltering && !hasActiveSort

    const browse = useArtists({ ...sort, search: debouncedQuery || undefined }, tab === "browse")
    const featured = useFeaturedArtists(showFeatured)
    const following = useFollowingArtists(
        {
            search: debouncedQuery || undefined,
            source: followingSource === "all" ? undefined : followingSource,
        },
        tab === "following",
    )
    const youtubeLibrary = useArtists(
        { source: "youtube", sort_by: "name", order: "asc" },
        tab === "youtube" && !debouncedQuery,
    )
    const youtube = useYouTubeArtists(debouncedQuery, tab === "youtube")
    const followArtist = useFollowArtist()
    const imports = useArtistImport()

    return {
        url,
        query,
        setQuery,
        debouncedQuery,
        isFiltering,
        showFeatured,
        followingSource,
        setFollowingSource,
        browse,
        featured,
        following,
        youtubeLibrary,
        youtube,
        imports,
        isFollowPending: followArtist.isPending,
        follow: async (artist: Artist) => {
            await followArtist.mutateAsync(artist.id)
        },
    }
}

export type ArtistsPageController = ReturnType<typeof useArtistsPage>
