import { useState } from "react"
import { toast } from "react-toastify"

import { playlistService } from "@/features/playlists/api"
import { usePlaylist, usePlaylists } from "@/features/playlists/hooks/use-playlists"
import { useQueueStore } from "@/features/queue"
import type { Playlist, Song } from "@/shared/types"

export interface MergeState {
    playlist: Playlist
    targetId: string
    sourceSongs: Song[]
}

/** State and actions behind a playlist's "More" menu (download, dedupe, merge, share). */
export function usePlaylistMenu({ playlists }: { playlists: Playlist[] }) {
    const addDownloadQueue = useQueueStore((s) => s.add)
    const { addSongsBulk, isAddingBulk, removeSongs, isRemoving } = usePlaylists()

    const [menuFor, setMenuFor] = useState<string | null>(null)
    const [isSharing, setIsSharing] = useState(false)
    const [dedupTarget, setDedupTarget] = useState<{ playlist: Playlist; songs: Song[] } | null>(
        null,
    )
    const [merge, setMerge] = useState<MergeState | null>(null)

    // Full song list of the playlist whose menu is open (cards only carry a preview).
    const { data: menuDetail } = usePlaylist(menuFor, { page_size: 500 })

    const songsFor = (playlist: Playlist): Song[] =>
        menuDetail?.id === playlist.id && menuDetail.songs.length > 0
            ? menuDetail.songs
            : (playlist.songs ?? [])

    const downloadAll = (playlist: Playlist) => {
        setMenuFor(null)
        const songs = songsFor(playlist)
        if (songs.length === 0) {
            toast.error("This playlist has no songs to download")
            return
        }
        songs.forEach((song) => addDownloadQueue(song, "audio", false))
        toast.success(`Added ${songs.length} songs to download queue`)
    }

    const share = async (playlist: Playlist) => {
        setIsSharing(true)
        try {
            const token = await playlistService.createShareLink(playlist.id)
            await navigator.clipboard.writeText(`${window.location.origin}/s/${token}`)
            toast.success("Share link copied")
        } catch {
            toast.error("Failed to create share link")
        }
        setIsSharing(false)
        setMenuFor(null)
    }

    const openMerge = (playlist: Playlist) => {
        setMenuFor(null)
        const others = playlists.filter((p) => p.id !== playlist.id)
        if (others.length < 1) {
            toast.error("Create at least two playlists to merge")
            return
        }
        setMerge({ playlist, targetId: others[0].id, sourceSongs: songsFor(playlist) })
    }

    const openDedup = (playlist: Playlist) => {
        setDedupTarget({ playlist, songs: songsFor(playlist) })
        setMenuFor(null)
    }

    const dedupCount = dedupTarget
        ? dedupTarget.songs.length - new Set(dedupTarget.songs.map((s) => s.id)).size
        : 0

    const confirmDedup = () => {
        if (!dedupTarget || dedupCount === 0) {
            setDedupTarget(null)
            return
        }
        const seen = new Set<string>()
        const dupIds: string[] = []
        for (const song of dedupTarget.songs) {
            if (seen.has(song.id)) dupIds.push(song.id)
            else seen.add(song.id)
        }
        removeSongs({ playlistId: dedupTarget.playlist.id, songIds: dupIds })
        setDedupTarget(null)
    }

    const confirmMerge = async () => {
        if (!merge?.targetId) return
        const target = playlists.find((p) => p.id === merge.targetId && p.id !== merge.playlist.id)
        if (!target) return
        try {
            const targetDetail = await playlistService.getById(target.id, { page_size: 500 })
            const targetIds = new Set(targetDetail.songs.map((s) => s.id))
            const songsToAdd = merge.sourceSongs.filter((s) => !targetIds.has(s.id))
            await addSongsBulk({ playlistId: target.id, songs: songsToAdd })
            toast.success(`Merged ${songsToAdd.length} songs into ${target.name}`)
        } catch {
            toast.error("Failed to merge playlists")
        }
        setMerge(null)
    }

    return {
        menuFor,
        setMenuFor,
        isSharing,
        downloadAll,
        share,
        openMerge,
        openDedup,
        dedupTarget,
        dedupCount,
        confirmDedup,
        cancelDedup: () => setDedupTarget(null),
        merge,
        setMergeTargetId: (targetId: string) =>
            setMerge((prev) => (prev ? { ...prev, targetId } : prev)),
        confirmMerge,
        cancelMerge: () => setMerge(null),
        isMergeLoading: isAddingBulk || isRemoving,
    }
}

export type PlaylistMenuController = ReturnType<typeof usePlaylistMenu>
