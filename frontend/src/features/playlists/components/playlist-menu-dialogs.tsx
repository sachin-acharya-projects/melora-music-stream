import { MergePlaylistDialog } from "@/features/playlists/components/merge-playlist-dialog"
import type { PlaylistMenuController } from "@/features/playlists/hooks/use-playlist-menu"
import type { Playlist } from "@/shared/types"
import { ConfirmDialog } from "@/shared/ui/confirm-dialog"

interface PlaylistMenuDialogsProps {
    menu: PlaylistMenuController
    playlists: Playlist[]
}

/** Dialogs opened from the playlist "More" menu (deduplicate, merge). */
export function PlaylistMenuDialogs({ menu, playlists }: PlaylistMenuDialogsProps) {
    const name = menu.dedupTarget?.playlist.name
    return (
        <>
            <ConfirmDialog
                isOpen={!!menu.dedupTarget}
                title='Deduplicate'
                message={
                    menu.dedupCount > 0
                        ? `Remove ${menu.dedupCount} duplicate ${menu.dedupCount === 1 ? "song" : "songs"} from "${name}"?`
                        : `No duplicate songs found in "${name}".`
                }
                confirmText={menu.dedupCount > 0 ? "Remove" : "OK"}
                onConfirm={menu.confirmDedup}
                onCancel={menu.cancelDedup}
                type={menu.dedupCount > 0 ? "danger" : "info"}
            />

            {menu.merge && (
                <MergePlaylistDialog
                    merge={menu.merge}
                    playlists={playlists}
                    isLoading={menu.isMergeLoading}
                    onTargetChange={menu.setMergeTargetId}
                    onConfirm={() => void menu.confirmMerge()}
                    onCancel={menu.cancelMerge}
                />
            )}
        </>
    )
}
