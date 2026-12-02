import type { PlaylistDetailController } from "@/features/playlists/hooks/use-playlist-detail"
import { toSelectionEvent } from "@/features/playlists/lib/selection-event"
import { usePlayerStore } from "@/features/player"
import { downloadSong } from "@/shared/lib/download"
import { MESSAGES } from "@/shared/lib/messages"
import type { Song } from "@/shared/types"
import { EmptyState } from "@/shared/ui/empty-state"
import { Pagination } from "@/shared/ui/pagination"
import { SongRow, type SongRowAction } from "@/shared/ui/song-row"
import { Reorder } from "framer-motion"
import { Download, ListMusic } from "lucide-react"
import { toast } from "react-toastify"

export function PlaylistSongList({ detail }: { detail: PlaylistDetailController }) {
    const addToNowPlaying = usePlayerStore((s) => s.addToQueue)
    const { songs, bulk, preferences, search } = detail
    const viewMode = preferences.viewMode
    const isReorderEnabled = detail.canEdit && viewMode === "list"

    if (songs.songs.length === 0) {
        return (
            <EmptyState
                icon={ListMusic}
                className='py-16'
                title={
                    search
                        ? "No songs found"
                        : songs.totalSongs === 0
                          ? "This playlist is empty"
                          : "No songs here yet"
                }
                description={
                    search
                        ? `Nothing matched "${search}". Try a different search.`
                        : "Add songs via 'Add Songs' or from the search page"
                }
            />
        )
    }

    const actionsFor = (song: Song): SongRowAction[] => [
        {
            label: "Add to Queue",
            icon: ListMusic,
            onClick: () => {
                addToNowPlaying(song)
                toast.success(MESSAGES.QUEUE_ADDED)
            },
        },
        { label: "Download", icon: Download, onClick: () => void downloadSong(song.id) },
    ]

    const rowProps = (song: Song) => ({
        song,
        selected: bulk.selectedSongIds.includes(song.id),
        onPlay: () => detail.play(songs.songs.indexOf(song)),
        onActivate: (e: React.MouseEvent) =>
            bulk.toggleSelect(song.id, toSelectionEvent(e), songs.songs),
        actions: actionsFor(song),
    })

    return (
        <>
            {isReorderEnabled ? (
                <Reorder.Group
                    axis='y'
                    values={songs.visibleSongs}
                    onReorder={songs.reorder}
                    className='flex flex-col gap-2'
                >
                    {songs.visibleSongs.map((song) => (
                        <SongRow key={song.id} {...rowProps(song)} reorderValue={song} />
                    ))}
                </Reorder.Group>
            ) : (
                <div
                    className={
                        viewMode === "grid"
                            ? "grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"
                            : "flex flex-col gap-2"
                    }
                >
                    {songs.visibleSongs.map((song) => (
                        <SongRow key={song.id} {...rowProps(song)} variant={viewMode} />
                    ))}
                </div>
            )}

            {preferences.isPaginated && (
                <Pagination
                    page={songs.page}
                    totalPages={songs.totalPages}
                    onPageChange={songs.setPage}
                />
            )}
        </>
    )
}
