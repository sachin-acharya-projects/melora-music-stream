import { useState } from "react"

import type { AdminArtistQuery } from "@/features/admin/api"
import { useAdminArtistActions, useAdminArtists } from "@/features/admin/hooks/use-admin"
import { ADMIN_PAGE_SIZE, useAdminListState } from "@/features/admin/hooks/use-admin-list-state"
import { type PublishedFilter, publishedParam } from "@/features/admin/lib/filters"
import type { AdminArtist } from "@/features/admin/types"

export type ArtistSourceFilter = "all" | "youtube" | "platform"

/** State and actions for the admin artists page. */
export function useAdminArtistsPage() {
    const list = useAdminListState()
    const [source, setSource] = useState<ArtistSourceFilter>("all")
    const [published, setPublished] = useState<PublishedFilter>("all")
    const [sort, setSort] = useState("created_at:desc")
    const [importOpen, setImportOpen] = useState(false)
    const [batchOpen, setBatchOpen] = useState(false)
    const [editing, setEditing] = useState<AdminArtist | null>(null)
    const [deleting, setDeleting] = useState<AdminArtist | null>(null)

    const [sortBy, order] = sort.split(":") as [
        NonNullable<AdminArtistQuery["sort_by"]>,
        "asc" | "desc",
    ]
    const artists = useAdminArtists({
        search: list.debouncedQuery || undefined,
        source: source === "all" ? undefined : source,
        published: publishedParam(published),
        sort_by: sortBy,
        order,
        page: list.page,
        page_size: ADMIN_PAGE_SIZE,
    })
    const actions = useAdminArtistActions()

    return {
        list,
        artists,
        items: artists.data?.items ?? [],
        total: artists.data?.total ?? 0,
        totalPages: list.totalPages(artists.data?.total),
        filters: {
            source,
            setSource: list.resetting(setSource),
            published,
            setPublished: list.resetting(setPublished),
            sort,
            setSort: list.resetting(setSort),
        },
        dialogs: {
            importOpen,
            setImportOpen,
            batchOpen,
            setBatchOpen,
            editing,
            setEditing,
            deleting,
            setDeleting,
        },
        busy: {
            feature: actions.featureArtist.isPending,
            publish: actions.publishArtist.isPending,
        },
        toggleFeature: (artist: AdminArtist) =>
            actions.featureArtist.mutate({ id: artist.id, featured: !artist.is_featured }),
        togglePublished: (artist: AdminArtist) =>
            actions.publishArtist.mutate({ id: artist.id, published: !artist.is_published }),
        deleteArtist: (artist: AdminArtist) => actions.deleteArtist.mutate(artist.id),
    }
}
