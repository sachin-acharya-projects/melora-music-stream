import { usePlayerStore } from "@/features/player"
import { usePlaylistOptions, usePlaylists } from "@/features/playlists"
import { useQueueStore } from "@/features/queue"
import { withCreatedAt } from "@/features/home/lib/song-mappers"
import { useSongSelection } from "@/shared/hooks/use-song-selection"
import { downloadSongs } from "@/shared/lib/download"
import { MESSAGES } from "@/shared/lib/messages"
import type { Song } from "@/shared/types"
import { useState, type MouseEvent } from "react"
import { toast } from "react-toastify"

/** Multi-select over the search song results and the bulk action bar's actions. */
export function useSelectionActions(songs: Song[]) {
    const selection = useSongSelection()
    const { selectedSongIds, clearSelection, getSelectedSongs } = selection
    const [playlistInput, setPlaylistInput] = useState("")
    const addDownloadQueue = useQueueStore((s) => s.add)
    const setPlaylist = usePlayerStore((s) => s.setPlaylist)
    const { addSongsBulk, createPlaylist, isAddingBulk, isCreating } = usePlaylists({}, false)
    const { data: playlistOptions } = usePlaylistOptions()

    // SongRow activates through a real <button>; useSongSelection ignores
    // clicks that originate in buttons (it predates SongRow), so only the
    // modifier state is forwarded.
    const toggleSelect = (id: string, e: MouseEvent, list: Song[]) =>
        selection.toggleSelect(
            id,
            { shiftKey: e.shiftKey, target: document.body } as unknown as MouseEvent,
            list,
        )

    const addToDownloadQueue = () => {
        const selected = getSelectedSongs(songs)
        selected.forEach((song) => addDownloadQueue(song, "audio", false))
        toast.success(`Added ${selected.length} items to download queue`)
        clearSelection()
    }

    const downloadNow = () => {
        downloadSongs(selectedSongIds)
        clearSelection()
    }

    const addToPlaylist = async () => {
        if (!playlistInput) return
        const songsToAdd = getSelectedSongs(songs)
        try {
            const existing = (playlistOptions ?? []).find(
                (p) => p.name?.toLowerCase() === playlistInput.toLowerCase(),
            )
            const playlistId = existing?.id ?? (await createPlaylist({ name: playlistInput })).id
            await addSongsBulk({ playlistId, songs: songsToAdd })
            toast.success(`Added ${songsToAdd.length} songs to ${playlistInput}`)
            clearSelection()
            setPlaylistInput("")
        } catch {
            toast.error(MESSAGES.ADD_SONGS_TO_PLAYLIST_FAILED)
        }
    }

    const playSelected = () => {
        const selected = getSelectedSongs(songs)
        if (selected.length === 0) return
        setPlaylist(selected.map(withCreatedAt), 0)
        clearSelection()
    }

    return {
        ...selection,
        toggleSelect,
        playlistOptions: playlistOptions ?? [],
        playlistInput,
        setPlaylistInput,
        isPlaylistLoading: isAddingBulk || isCreating,
        addToDownloadQueue,
        downloadNow,
        addToPlaylist,
        playSelected,
    }
}
