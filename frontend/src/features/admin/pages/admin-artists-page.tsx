import { Import, Plus, Youtube } from "lucide-react"

import { AdminLayout } from "@/features/admin/components/admin-layout"
import { AdminArtistRow } from "@/features/admin/components/artists/admin-artist-row"
import { AdminArtistsToolbar } from "@/features/admin/components/artists/admin-artists-toolbar"
import { BatchImportArtistsDialog } from "@/features/admin/components/artists/batch-import-artists-dialog"
import { EditArtistDialog } from "@/features/admin/components/artists/edit-artist-dialog"
import { ImportArtistDialog } from "@/features/admin/components/artists/import-artist-dialog"
import { AdminHeaderButton } from "@/features/admin/components/common/admin-header-button"
import { AdminListPanel } from "@/features/admin/components/common/admin-list-panel"
import { AdminPageHeader } from "@/features/admin/components/common/admin-page-header"
import { useAdminArtistsPage } from "@/features/admin/hooks/use-admin-artists-page"
import { useTitle } from "@/shared/hooks/use-title"
import { ConfirmDialog } from "@/shared/ui/confirm-dialog"

export default function AdminArtistsPage() {
    useTitle("Admin · Artists")
    const page = useAdminArtistsPage()
    const { list, filters, dialogs } = page

    return (
        <AdminLayout>
            <AdminPageHeader
                title='Artists'
                accent='Manager'
                description='Import, curate and edit the artist catalog'
                actions={
                    <>
                        <AdminHeaderButton
                            primary
                            label='Import artist'
                            icon={Plus}
                            onClick={() => dialogs.setImportOpen(true)}
                        />
                        <AdminHeaderButton
                            label='Batch import'
                            icon={Import}
                            onClick={() => dialogs.setBatchOpen(true)}
                        />
                    </>
                }
            />

            <AdminArtistsToolbar
                query={list.query}
                onQueryChange={list.setQuery}
                source={filters.source}
                onSourceChange={filters.setSource}
                published={filters.published}
                onPublishedChange={filters.setPublished}
                sort={filters.sort}
                onSortChange={filters.setSort}
            />

            <AdminListPanel
                query={page.artists}
                total={page.total}
                noun='artist'
                isEmpty={page.items.length === 0}
                emptyIcon={Youtube}
                emptyText={
                    list.debouncedQuery
                        ? `Nothing matched "${list.debouncedQuery}"`
                        : "No artists in the catalog yet"
                }
                page={list.page}
                totalPages={page.totalPages}
                onPageChange={list.setPage}
            >
                {page.items.map((artist) => (
                    <AdminArtistRow
                        key={artist.id}
                        artist={artist}
                        busy={page.busy}
                        onToggleFeature={() => page.toggleFeature(artist)}
                        onTogglePublished={() => page.togglePublished(artist)}
                        onEdit={() => dialogs.setEditing(artist)}
                        onDelete={() => dialogs.setDeleting(artist)}
                    />
                ))}
            </AdminListPanel>

            {dialogs.importOpen && (
                <ImportArtistDialog onClose={() => dialogs.setImportOpen(false)} />
            )}
            {dialogs.batchOpen && (
                <BatchImportArtistsDialog
                    onClose={() => dialogs.setBatchOpen(false)}
                    onDone={() => list.setPage(1)}
                />
            )}
            {dialogs.editing && (
                <EditArtistDialog
                    artist={dialogs.editing}
                    onClose={() => dialogs.setEditing(null)}
                />
            )}
            <ConfirmDialog
                isOpen={!!dialogs.deleting}
                title={`Delete ${dialogs.deleting?.name}?`}
                message='This permanently removes the artist and its relations from the catalog. This cannot be undone.'
                confirmText='Delete'
                onConfirm={() => {
                    if (dialogs.deleting) page.deleteArtist(dialogs.deleting)
                }}
                onCancel={() => dialogs.setDeleting(null)}
            />
        </AdminLayout>
    )
}
