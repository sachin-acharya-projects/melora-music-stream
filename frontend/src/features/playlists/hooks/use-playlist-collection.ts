import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { toast } from "react-toastify"

import { usePlayerStore } from "@/features/player"
import { playlistService } from "@/features/playlists/api"
import { usePlaylistMenu } from "@/features/playlists/hooks/use-playlist-menu"
import { usePlaylists } from "@/features/playlists/hooks/use-playlists"
import type { PlaylistsTab } from "@/features/playlists/lib/tabs"
import { MESSAGES } from "@/shared/lib/messages"
import type { Playlist } from "@/shared/types"

export type CreatePlaylistMode = "create" | "import"

/** Controller for the playlist grid: selection, card actions and dialogs. */
export function usePlaylistCollection(playlists: Playlist[], view: PlaylistsTab) {
    const navigate = useNavigate()
    const setPlaylist = usePlayerStore((s) => s.setPlaylist)
    const { renamePlaylist, deletePlaylist, deletePlaylistsBulk } = usePlaylists()
    const menu = usePlaylistMenu({ playlists })

    const [createMode, setCreateMode] = useState<CreatePlaylistMode | null>(null)
    const [isSearchAddOpen, setIsSearchAddOpen] = useState(false)
    const [editingId, setEditingId] = useState<string | null>(null)
    const [playlistToDelete, setPlaylistToDelete] = useState<Playlist | null>(null)
    const [selectedIds, setSelectedIds] = useState<string[]>([])
    const [isBulkDeleteOpen, setIsBulkDeleteOpen] = useState(false)
    const [expandedDescriptionId, setExpandedDescriptionId] = useState<string | null>(null)

    const clearSelection = () => setSelectedIds([])

    const playSongsOf = async (ids: string[], openId: string | undefined) => {
        try {
            const details = await Promise.all(
                ids.map((id) => playlistService.getById(id, { page_size: 500 })),
            )
            const songs = details.flatMap((detail) => detail.songs)
            if (songs.length > 0) {
                setPlaylist(songs, 0, openId ?? null)
                void navigate(`/playlists?playlist=${openId}`)
            }
        } catch {
            toast.error(MESSAGES.SEARCH_PLAY_FAILED)
        }
    }

    return {
        menu,
        openPlaylist: (id: string) => navigate(`/playlists?view=${view}&playlist=${id}`),
        playAll: async (playlist: Playlist) => {
            try {
                const detail = await playlistService.getById(playlist.id, { page_size: 500 })
                setPlaylist(detail.songs, 0, playlist.id)
                void navigate(`/playlists?view=${view}&playlist=${playlist.id}`)
            } catch {
                toast.error(MESSAGES.SEARCH_PLAY_FAILED)
            }
        },

        selectedIds,
        isSelected: (id: string) => selectedIds.includes(id),
        toggleSelect: (id: string) =>
            setSelectedIds((prev) =>
                prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
            ),
        toggleSelectAll: () =>
            setSelectedIds((prev) =>
                prev.length === playlists.length ? [] : playlists.map((p) => p.id),
            ),
        clearSelection,
        playSelected: async () => {
            const firstId = playlists.find((p) => selectedIds.includes(p.id))?.id
            await playSongsOf(selectedIds, firstId)
            clearSelection()
        },
        isBulkDeleteOpen,
        setIsBulkDeleteOpen,
        confirmBulkDelete: () => {
            // The mutation's onError already toasts; swallow the rejection so
            // mutateAsync doesn't surface as an unhandled promise rejection.
            deletePlaylistsBulk(selectedIds).catch(() => undefined)
            setIsBulkDeleteOpen(false)
            clearSelection()
        },

        editingId,
        startRename: (id: string) => setEditingId(id),
        cancelRename: () => setEditingId(null),
        submitRename: (id: string, name: string) => {
            if (name) renamePlaylist({ id, name })
            setEditingId(null)
        },

        playlistToDelete,
        requestDelete: setPlaylistToDelete,
        confirmDelete: () => {
            if (playlistToDelete) deletePlaylist(playlistToDelete.id)
            setPlaylistToDelete(null)
        },
        cancelDelete: () => setPlaylistToDelete(null),

        expandedDescriptionId,
        toggleDescription: (id: string) =>
            setExpandedDescriptionId((prev) => (prev === id ? null : id)),

        createMode,
        setCreateMode,
        isSearchAddOpen,
        setIsSearchAddOpen,
    }
}

export type PlaylistCollectionController = ReturnType<typeof usePlaylistCollection>
