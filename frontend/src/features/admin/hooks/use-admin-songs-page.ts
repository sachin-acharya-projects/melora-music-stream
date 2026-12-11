import { useState } from "react"

import { useAdminSongActions, useAdminSongs } from "@/features/admin/hooks/use-admin"
import { ADMIN_PAGE_SIZE, useAdminListState } from "@/features/admin/hooks/use-admin-list-state"
import { type PublishedFilter, publishedParam } from "@/features/admin/lib/filters"
import type { AdminSong } from "@/features/admin/types"

/** State and actions for the admin songs page. */
export function useAdminSongsPage() {
    const list = useAdminListState()
    const [published, setPublished] = useState<PublishedFilter>("all")
    const [importOpen, setImportOpen] = useState(false)
    const [playlistImportOpen, setPlaylistImportOpen] = useState(false)
    const [editing, setEditing] = useState<AdminSong | null>(null)
    const [deleting, setDeleting] = useState<AdminSong | null>(null)

    const songs = useAdminSongs({
        search: list.debouncedQuery || undefined,
        published: publishedParam(published),
        page: list.page,
        page_size: ADMIN_PAGE_SIZE,
    })
    const actions = useAdminSongActions()

    return {
        list,
        songs,
        items: songs.data?.items ?? [],
        total: songs.data?.total ?? 0,
        totalPages: list.totalPages(songs.data?.total),
        published,
        setPublished: list.resetting(setPublished),
        dialogs: {
            importOpen,
            setImportOpen,
            playlistImportOpen,
            setPlaylistImportOpen,
            editing,
            setEditing,
            deleting,
            setDeleting,
        },
        busy: { feature: actions.featureSong.isPending, publish: actions.publishSong.isPending },
        openOnYouTube: (song: AdminSong) =>
            window.open(
                `https://www.youtube.com/watch?v=${song.id}`,
                "_blank",
                "noopener,noreferrer",
            ),
        toggleFeature: (song: AdminSong) =>
            actions.featureSong.mutate({ id: song.id, featured: !song.is_featured }),
        togglePublished: (song: AdminSong) =>
            actions.publishSong.mutate({ id: song.id, published: !song.is_published }),
        deleteSong: (song: AdminSong) => actions.deleteSong.mutate(song.id),
    }
}
