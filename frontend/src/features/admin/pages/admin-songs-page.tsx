import { ListMusic, Plus } from "lucide-react"

import { AdminLayout } from "@/features/admin/components/admin-layout"
import { AdminHeaderButton } from "@/features/admin/components/common/admin-header-button"
import { AdminListPanel } from "@/features/admin/components/common/admin-list-panel"
import { AdminPageHeader } from "@/features/admin/components/common/admin-page-header"
import { AdminSearchInput } from "@/features/admin/components/common/admin-search-input"
import { AdminSegmentedTabs } from "@/features/admin/components/common/admin-segmented-tabs"
import { AdminSongRow } from "@/features/admin/components/songs/admin-song-row"
import { EditSongDialog } from "@/features/admin/components/songs/edit-song-dialog"
import { ImportPlaylistDialog } from "@/features/admin/components/songs/import-playlist-dialog"
import { ImportSongDialog } from "@/features/admin/components/songs/import-song-dialog"
import { useAdminSongsPage } from "@/features/admin/hooks/use-admin-songs-page"
import { PUBLISHED_TABS } from "@/features/admin/lib/filters"
import { useTitle } from "@/shared/hooks/use-title"
import { ConfirmDialog } from "@/shared/ui/confirm-dialog"

export default function AdminSongsPage() {
    useTitle("Admin · Songs")
    const page = useAdminSongsPage()
    const { list, dialogs } = page

    return (
        <AdminLayout>
            <AdminPageHeader
                title='Songs'
                accent='Manager'
                description='Import, curate and edit the song catalog'
                actions={
                    <>
                        <AdminHeaderButton
                            label='Import playlist'
                            icon={ListMusic}
                            onClick={() => dialogs.setPlaylistImportOpen(true)}
                        />
                        <AdminHeaderButton
                            primary
                            label='Import song'
                            icon={Plus}
                            onClick={() => dialogs.setImportOpen(true)}
                        />
                    </>
                }
            />

            <div className='mb-4 flex flex-wrap items-center gap-3'>
                <AdminSearchInput
                    value={list.query}
                    onChange={list.setQuery}
                    placeholder='Search title or uploader...'
                    className='w-64'
                />
                <AdminSegmentedTabs
                    label='Visibility'
                    tabs={PUBLISHED_TABS}
                    value={page.published}
                    onChange={page.setPublished}
                />
            </div>

            <AdminListPanel
                query={page.songs}
                total={page.total}
                noun='song'
                isEmpty={page.items.length === 0}
                emptyIcon={ListMusic}
                emptyText={
                    list.debouncedQuery
                        ? `Nothing matched "${list.debouncedQuery}"`
                        : "No songs in the catalog yet"
                }
                page={list.page}
                totalPages={page.totalPages}
                onPageChange={list.setPage}
            >
                {page.items.map((song) => (
                    <AdminSongRow
                        key={song.id}
                        song={song}
                        busy={page.busy}
                        onOpen={() => page.openOnYouTube(song)}
                        onToggleFeature={() => page.toggleFeature(song)}
                        onTogglePublished={() => page.togglePublished(song)}
                        onEdit={() => dialogs.setEditing(song)}
                        onDelete={() => dialogs.setDeleting(song)}
                    />
                ))}
            </AdminListPanel>

            {dialogs.importOpen && (
                <ImportSongDialog onClose={() => dialogs.setImportOpen(false)} />
            )}
            {dialogs.playlistImportOpen && (
                <ImportPlaylistDialog onClose={() => dialogs.setPlaylistImportOpen(false)} />
            )}
            {dialogs.editing && (
                <EditSongDialog song={dialogs.editing} onClose={() => dialogs.setEditing(null)} />
            )}
            <ConfirmDialog
                isOpen={!!dialogs.deleting}
                title={`Delete "${dialogs.deleting?.title}"?`}
                message='This permanently removes the song from the catalog. This cannot be undone.'
                confirmText='Delete'
                onConfirm={() => {
                    if (dialogs.deleting) page.deleteSong(dialogs.deleting)
                }}
                onCancel={() => dialogs.setDeleting(null)}
            />
        </AdminLayout>
    )
}
