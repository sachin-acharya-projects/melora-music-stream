import { useState } from "react"
import { useNavigate, useSearchParams } from "react-router-dom"

import { usePlayerStore } from "@/features/player"
import { usePlaylistBulkActions } from "@/features/playlists/hooks/use-playlist-bulk-actions"
import { usePlaylistMenu } from "@/features/playlists/hooks/use-playlist-menu"
import { usePlaylistPreferences } from "@/features/playlists/hooks/use-playlist-preferences"
import { usePlaylistSongs } from "@/features/playlists/hooks/use-playlist-songs"
import {
    useFollowPlaylist,
    usePlaylist,
    usePlaylists,
    useToggleCollaborative,
} from "@/features/playlists/hooks/use-playlists"
import { playlistsQueries } from "@/features/playlists/queries"
import { useDebounce } from "@/shared/hooks/use-debounce"
import { useTitle } from "@/shared/hooks/use-title"

const SEARCH_PAGE_SIZE = 500

export type PlaylistDetailDialog =
    "rename" | "import" | "search-add" | "collaborators" | "more-info" | "delete" | null

/** Controller for the playlist detail view: data, preferences, actions and dialogs. */
export function usePlaylistDetail(playlistId: string) {
    const navigate = useNavigate()
    const [searchParams] = useSearchParams()
    const setPlaylist = usePlayerStore((s) => s.setPlaylist)
    const playlistsApi = usePlaylists()
    const followPlaylist = useFollowPlaylist()
    const toggleCollaborative = useToggleCollaborative()
    const preferences = usePlaylistPreferences(playlistId)
    const [search, setSearch] = useState("")
    const debouncedSearch = useDebounce(search, 250)
    const [dialog, setDialog] = useState<PlaylistDetailDialog>(null)

    const detailOptions = {
        q: debouncedSearch || undefined,
        sort_by: preferences.sortBy,
        order: preferences.sortOrder,
        page_size: SEARCH_PAGE_SIZE,
    }
    const query = usePlaylist(playlistId, detailOptions)
    const playlist = query.data
    useTitle(playlist?.name ?? "Playlist")

    const songs = usePlaylistSongs(
        playlistId,
        playlist,
        playlistsQueries.detail(playlistId, detailOptions).queryKey,
        preferences.isPaginated,
    )
    const bulk = usePlaylistBulkActions(playlistId, songs.songs)
    const menu = usePlaylistMenu({ playlists: playlistsApi.playlists })

    const isOwner = playlist?.is_owner ?? false
    const canEdit = isOwner || (playlist?.is_editor ?? false)

    const navigateBackToCollection = () => {
        const params = new URLSearchParams(searchParams)
        params.delete("playlist")
        params.delete("page")
        const qs = params.toString()
        void navigate(qs ? `/playlists?${qs}` : "/playlists")
    }

    return {
        playlistId,
        query,
        playlist,
        name: playlist?.name ?? "",
        isOwner,
        canEdit,
        preferences,
        songs,
        bulk,
        menu,
        playlists: playlistsApi.playlists,
        search,
        setSearch: (value: string) => {
            setSearch(value)
            songs.setPage(1)
        },
        dialog,
        setDialog,
        closeDialog: () => setDialog(null),
        navigateBackToCollection,
        play: (index: number) => setPlaylist(songs.songs, index, playlistId),
        shuffle: () => {
            const shuffled = [...songs.songs].sort(() => Math.random() - 0.5)
            setPlaylist(shuffled, 0, playlistId)
        },
        sync: () => playlistsApi.syncPlaylist(playlistId).catch(() => undefined),
        isSyncing: playlistsApi.isSyncing,
        follow: () => followPlaylist.mutateAsync(playlistId),
        isFollowPending: followPlaylist.isPending,
        toggleVisibility: () => {
            if (!playlist) return
            playlistsApi.updatePlaylist({
                id: playlistId,
                payload: { visibility: playlist.visibility === "public" ? "private" : "public" },
            })
        },
        isUpdating: playlistsApi.isUpdating,
        toggleCollaborative: () => toggleCollaborative.mutate(playlistId),
        isTogglingCollaborative: toggleCollaborative.isPending,
        rename: (name: string) => playlistsApi.renamePlaylist({ id: playlistId, name }),
        importInto: (url: string) => playlistsApi.importPlaylist({ url, id: playlistId }),
        isImporting: playlistsApi.isImporting,
        deletePlaylist: () => {
            playlistsApi.deletePlaylist(playlistId)
            navigateBackToCollection()
        },
    }
}

export type PlaylistDetailController = ReturnType<typeof usePlaylistDetail>
