import type { Song } from "@/shared/types"
import { SongRow } from "@/shared/ui/song-row"
import { ViewToggle } from "@/shared/ui/view-toggle"
import { Download, ListMusic } from "lucide-react"
import type { MouseEvent } from "react"

interface SongResultsProps {
    songs: Song[]
    viewMode: "grid" | "list"
    onViewModeChange: (view: "grid" | "list") => void
    selectedSongIds: string[]
    onToggleSelect: (id: string, e: MouseEvent, songs: Song[]) => void
    onToggleSelectAll: (ids: string[]) => void
    onPlaySongs: (songs: Song[], index: number) => void
    onAddToQueue: (song: Song) => void
    onDownload: (id: string) => void
}

export function SongResults({
    songs,
    viewMode,
    onViewModeChange,
    selectedSongIds,
    onToggleSelect,
    onToggleSelectAll,
    onPlaySongs,
    onAddToQueue,
    onDownload,
}: SongResultsProps) {
    return (
        <div className='flex flex-col gap-6'>
            <div className='flex items-center justify-between'>
                <div className='flex items-center gap-4'>
                    <button
                        type='button'
                        onClick={() => onToggleSelectAll(songs.map((s) => s.id))}
                        className='cursor-pointer rounded-lg bg-primary-hover px-4 py-2 text-sm font-bold text-white transition hover:bg-primary-active focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none active:scale-95'
                    >
                        {selectedSongIds.length === songs.length ? "Deselect All" : "Select All"}
                    </button>
                    <p className='text-sm text-gray-600 dark:text-gray-400' aria-live='polite'>
                        {selectedSongIds.length} selected
                    </p>
                </div>

                <ViewToggle view={viewMode} onChange={onViewModeChange} />
            </div>

            <div
                className={
                    viewMode === "grid"
                        ? "grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"
                        : "flex flex-col gap-2"
                }
            >
                {songs.map((song, index) => {
                    const queueAction = {
                        label: "Add to Queue",
                        icon: ListMusic,
                        onClick: () => onAddToQueue(song),
                    }
                    return (
                        <SongRow
                            key={song.id}
                            variant={viewMode}
                            song={song}
                            selected={selectedSongIds.includes(song.id)}
                            onActivate={(e) => onToggleSelect(song.id, e, songs)}
                            onPlay={() => onPlaySongs(songs, index)}
                            actions={
                                viewMode === "grid"
                                    ? [
                                          queueAction,
                                          {
                                              label: "Download MP3",
                                              icon: Download,
                                              onClick: () => onDownload(song.id),
                                          },
                                      ]
                                    : [queueAction]
                            }
                        />
                    )
                })}
            </div>
        </div>
    )
}
