import { type QueryKey, useQueryClient } from "@tanstack/react-query"
import { useMemo, useState } from "react"

import { usePageParam } from "@/features/playlists/hooks/use-page-param"
import { usePlaylists } from "@/features/playlists/hooks/use-playlists"
import type { PlaylistDetail } from "@/features/playlists/types"
import type { Song } from "@/shared/types"

export const PLAYLIST_PAGE_SIZE = 10

/**
 * The playlist's songs as shown on screen: an optimistic local copy (for
 * drag reordering), the current URL-driven page and the reorder handler.
 */
export function usePlaylistSongs(
    playlistId: string,
    playlist: PlaylistDetail | null | undefined,
    queryKey: QueryKey,
    isPaginated: boolean,
) {
    const queryClient = useQueryClient()
    const { reorderPlaylist } = usePlaylists()
    const serverSongs = useMemo(() => playlist?.songs ?? [], [playlist?.songs])

    const [prevSongs, setPrevSongs] = useState(serverSongs)
    const [songs, setSongs] = useState<Song[]>(serverSongs)
    if (prevSongs !== serverSongs) {
        setPrevSongs(serverSongs)
        setSongs(serverSongs)
    }

    const totalPages = Math.max(1, Math.ceil(songs.length / PLAYLIST_PAGE_SIZE))
    const { page, setPage } = usePageParam(totalPages, isPaginated)
    const visibleSongs = isPaginated
        ? songs.slice((page - 1) * PLAYLIST_PAGE_SIZE, page * PLAYLIST_PAGE_SIZE)
        : songs

    const reorder = (newSongs: Song[]) => {
        const start = isPaginated ? (page - 1) * PLAYLIST_PAGE_SIZE : 0
        const updated = [...songs]
        updated.splice(start, newSongs.length, ...newSongs)
        setSongs(updated)

        queryClient.setQueryData<PlaylistDetail | null>(queryKey, (prev) => {
            if (!prev) return prev
            const cached = [...prev.songs]
            cached.splice(start, newSongs.length, ...newSongs)
            return { ...prev, songs: cached }
        })

        reorderPlaylist({ playlistId, songIds: updated.map((s) => s.id) }).catch(() => {
            // Error toast is handled by the mutation's onError.
        })
    }

    return {
        songs,
        visibleSongs,
        page,
        totalPages,
        setPage,
        reorder,
        totalSongs: playlist?.total_songs ?? serverSongs.length,
        totalDuration:
            playlist?.total_duration ??
            serverSongs.reduce((acc, song) => acc + (song.duration || 0), 0),
    }
}
