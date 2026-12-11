import { useState } from "react"
import { toast } from "react-toastify"

import { usePlayerStore } from "@/features/player"
import { usePlaylists } from "@/features/playlists/hooks/use-playlists"
import { useQueueStore } from "@/features/queue"
import { useSongSelection } from "@/shared/hooks/use-song-selection"
import { downloadSongs } from "@/shared/lib/download"
import { MESSAGES } from "@/shared/lib/messages"
import type { Song } from "@/shared/types"

/** Song selection inside a playlist and the bulk actions of the selection bar. */
export function usePlaylistBulkActions(playlistId: string, songs: Song[]) {
    const { playlists, addSongsBulk, isAddingBulk, createPlaylist, removeSongs, isRemoving } =
        usePlaylists()
    const setPlaylist = usePlayerStore((s) => s.setPlaylist)
    const addDownloadQueue = useQueueStore((s) => s.add)
    const selection = useSongSelection()
    const { selectedSongIds, clearSelection, getSelectedSongs } = selection
    const [targetPlaylist, setTargetPlaylist] = useState("")
    const [isRemoveOpen, setIsRemoveOpen] = useState(false)

    const playSelected = () => {
        const selected = getSelectedSongs(songs)
        if (selected.length === 0) return
        setPlaylist(selected, 0, playlistId)
        clearSelection()
    }

    const addSelectedToDownloadQueue = () => {
        const selected = getSelectedSongs(songs)
        selected.forEach((song) => addDownloadQueue(song, "audio", false))
        toast.success(`Added ${selected.length} items to download queue`)
        clearSelection()
    }

    const addSelectedToPlaylist = async () => {
        if (!targetPlaylist) return
        const songsToAdd = getSelectedSongs(songs)
        try {
            const existing = playlists.find(
                (p) =>
                    p.name?.toLowerCase() === targetPlaylist.toLowerCase() ||
                    p.id === targetPlaylist,
            )
            const targetId = existing?.id ?? (await createPlaylist({ name: targetPlaylist })).id
            await addSongsBulk({ playlistId: targetId, songs: songsToAdd })
            toast.success(`Added ${songsToAdd.length} items to playlist`)
            clearSelection()
            setTargetPlaylist("")
        } catch {
            toast.error(MESSAGES.ADD_SONGS_FAILED)
        }
    }

    const downloadSelected = () => {
        downloadSongs(selectedSongIds)
        clearSelection()
    }

    const confirmRemoveSelected = () => {
        removeSongs({ playlistId, songIds: selectedSongIds })
        setIsRemoveOpen(false)
        clearSelection()
    }

    return {
        ...selection,
        playlists,
        targetPlaylist,
        setTargetPlaylist,
        playSelected,
        addSelectedToDownloadQueue,
        addSelectedToPlaylist,
        downloadSelected,
        isRemoveOpen,
        openRemove: () => setIsRemoveOpen(true),
        closeRemove: () => setIsRemoveOpen(false),
        confirmRemoveSelected,
        isBusy: isAddingBulk || isRemoving,
    }
}
