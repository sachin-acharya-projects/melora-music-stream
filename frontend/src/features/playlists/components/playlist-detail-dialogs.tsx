import { CollaboratorsDialog } from "@/features/playlists/components/collaborators-dialog"
import { ImportIntoPlaylistDialog } from "@/features/playlists/components/import-into-playlist-dialog"
import { PlaylistMenuDialogs } from "@/features/playlists/components/playlist-menu-dialogs"
import { PlaylistMoreInfoDialog } from "@/features/playlists/components/playlist-more-info-dialog"
import { RenamePlaylistDialog } from "@/features/playlists/components/rename-playlist-dialog"
import { SearchAddDialog } from "@/features/playlists/components/search-add-dialog"
import type { PlaylistDetailController } from "@/features/playlists/hooks/use-playlist-detail"
import { ConfirmDialog } from "@/shared/ui/confirm-dialog"

export function PlaylistDetailDialogs({ detail }: { detail: PlaylistDetailController }) {
    const { dialog, closeDialog, bulk, playlist } = detail
    return (
        <>
            <ConfirmDialog
                isOpen={bulk.isRemoveOpen}
                title='Remove Songs'
                message={`Are you sure you want to remove ${bulk.selectedSongIds.length} songs from the playlist?`}
                confirmText='Remove'
                onConfirm={bulk.confirmRemoveSelected}
                onCancel={bulk.closeRemove}
                type='danger'
            />
            <ConfirmDialog
                isOpen={dialog === "delete"}
                title='Delete Playlist'
                message={`Are you sure you want to delete "${detail.name}"? This action cannot be undone.`}
                confirmText='Delete'
                onConfirm={detail.deletePlaylist}
                onCancel={closeDialog}
                type='danger'
            />
            {dialog === "import" && (
                <ImportIntoPlaylistDialog
                    playlistName={detail.name}
                    isImporting={detail.isImporting}
                    onImport={detail.importInto}
                    onBrowseCatalog={() => detail.setDialog("search-add")}
                    onClose={closeDialog}
                />
            )}
            {dialog === "rename" && (
                <RenamePlaylistDialog
                    currentName={detail.name}
                    onRename={detail.rename}
                    onClose={closeDialog}
                />
            )}
            {dialog === "collaborators" && (
                <CollaboratorsDialog
                    playlistId={detail.playlistId}
                    canManage={detail.isOwner}
                    onClose={closeDialog}
                />
            )}
            {dialog === "search-add" && (
                <SearchAddDialog
                    playlists={detail.playlists}
                    lockedTargetId={detail.playlistId}
                    onClose={closeDialog}
                    onSwitchToImport={() => detail.setDialog("import")}
                />
            )}
            {dialog === "more-info" && playlist && (
                <PlaylistMoreInfoDialog playlist={playlist} onClose={closeDialog} />
            )}
            <PlaylistMenuDialogs menu={detail.menu} playlists={detail.playlists} />
        </>
    )
}
