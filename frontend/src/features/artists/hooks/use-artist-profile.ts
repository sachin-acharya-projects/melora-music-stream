import { useState } from "react"

import {
    useArtist,
    useArtistAlbums,
    useArtistRecentlyPlayed,
    useArtistSongs,
    useFollowArtist,
} from "@/features/artists/hooks/use-artists"
import { toPlayableSongs } from "@/features/artists/lib/album-key"
import { usePlayerStore } from "@/features/player"
import type { ArtistSong } from "@/shared/types"

export type ArtistTab = "songs" | "albums"

/** Controller for the artist profile page: queries, tab state and play actions. */
export function useArtistProfile(slug: string | null) {
    const [tab, setTab] = useState<ArtistTab>("songs")
    const [showMoreInfo, setShowMoreInfo] = useState(false)

    const artistQuery = useArtist(slug)
    const songsQuery = useArtistSongs(slug)
    const albumsQuery = useArtistAlbums(tab === "albums" ? slug : null)
    const recentlyPlayedQuery = useArtistRecentlyPlayed(slug)
    const followArtist = useFollowArtist()
    const setPlaylist = usePlayerStore((s) => s.setPlaylist)

    const artist = artistQuery.data
    const songs = songsQuery.data ?? []
    const playableSongs = toPlayableSongs(songs)
    const totalDuration = playableSongs.reduce((acc, s) => acc + (s.duration || 0), 0)

    const play = (list: ArtistSong[], index: number) => {
        if (artist) setPlaylist(toPlayableSongs(list), index, `artist:${artist.id}`)
    }

    return {
        artistQuery,
        artist,
        songsQuery,
        albumsQuery,
        songs,
        playableSongs,
        totalDuration,
        recentlyPlayed: recentlyPlayedQuery.data ?? [],
        tab,
        setTab,
        showMoreInfo,
        setShowMoreInfo,
        followArtist,
        play,
        playAll: () => play(songs, 0),
        shuffle: () => play(songs, 0),
        toggleFollow: async () => {
            if (artist) await followArtist.mutateAsync(artist.id)
        },
    }
}
