import { ChevronLeft } from "lucide-react"

import { BulkActionBar } from "@/features/playlists/components/bulk-action-bar"
import { PlaylistDetailDialogs } from "@/features/playlists/components/playlist-detail-dialogs"
import { PlaylistDetailHeader } from "@/features/playlists/components/playlist-detail-header"
import { PlaylistDetailToolbar } from "@/features/playlists/components/playlist-detail-toolbar"
import { PlaylistSongList } from "@/features/playlists/components/playlist-song-list"
import { usePlaylistDetail } from "@/features/playlists/hooks/use-playlist-detail"
import { Container } from "@/shared/ui/container"
import { QueryState } from "@/shared/ui/query-state"

export function PlaylistDetail({ playlistId }: { playlistId: string }) {
    const detail = usePlaylistDetail(playlistId)
    const { bulk, songs } = detail

    return (
        <Container width='content'>
            <button
                type='button'
                onClick={detail.navigateBackToCollection}
                className='text-ink-500 hover:text-primary focus-visible:ring-ring mb-6 flex cursor-pointer items-center gap-1 rounded-sm text-sm transition-colors focus-visible:ring-2 focus-visible:outline-none'
            >
                <ChevronLeft className='size-4' /> Playlists
            </button>

            <QueryState
                query={{ ...detail.query, isLoading: detail.query.isLoading && !detail.playlist }}
            >
                <PlaylistDetailHeader detail={detail} />
                <PlaylistDetailToolbar detail={detail} />
                <PlaylistSongList detail={detail} />
            </QueryState>

            <BulkActionBar
                isVisible={detail.canEdit && bulk.selectedSongIds.length > 0}
                selectedCount={bulk.selectedSongIds.length}
                totalCount={songs.songs.length}
                onSelectAll={() => bulk.toggleSelectAll(songs.songs.map((s) => s.id))}
                onPlay={bulk.playSelected}
                playlists={bulk.playlists}
                playlistValue={bulk.targetPlaylist}
                onPlaylistValueChange={bulk.setTargetPlaylist}
                onAddToPlaylist={() => void bulk.addSelectedToPlaylist()}
                isPlaylistLoading={bulk.isBusy}
                onAddToQueue={bulk.addSelectedToDownloadQueue}
                onDownload={bulk.downloadSelected}
                onDelete={bulk.openRemove}
                onClear={bulk.clearSelection}
            />

            <PlaylistDetailDialogs detail={detail} />
        </Container>
    )
}
