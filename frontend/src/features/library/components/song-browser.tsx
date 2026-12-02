import { useSongBrowser } from "@/features/library/hooks/use-song-browser"
import { SongBrowserToolbar } from "@/features/library/components/song-browser-toolbar"
import { useThemeStore } from "@/features/theme"
import { downloadSong } from "@/shared/lib/download"
import type { ArtistSong } from "@/shared/types"
import { EmptyState } from "@/shared/ui/empty-state"
import { Pagination } from "@/shared/ui/pagination"
import { SongRow } from "@/shared/ui/song-row"
import { Spinner } from "@/shared/ui/spinner"
import { Download, ListMusic } from "lucide-react"

interface SongBrowserProps {
    songs: ArtistSong[]
    isLoading?: boolean
    onPlay: (songs: ArtistSong[], index: number) => void
}

export function SongBrowser({ songs, isLoading, onPlay }: SongBrowserProps) {
    const viewMode = useThemeStore((s) => s.viewMode)
    const setViewMode = useThemeStore((s) => s.setViewMode)
    const browser = useSongBrowser(songs)
    const { filtered, visible, search } = browser

    return (
        <div>
            <SongBrowserToolbar
                search={search}
                onSearchChange={browser.setSearch}
                sort={browser.sort}
                onSortChange={browser.setSort}
                isPaginated={browser.isPaginated}
                onTogglePaginated={browser.togglePaginated}
                viewMode={viewMode}
                onViewModeChange={setViewMode}
            />

            {isLoading ? (
                <div className='flex justify-center pt-12'>
                    <Spinner size='xl' className='text-primary-hover h-10 w-10' />
                </div>
            ) : filtered.length === 0 ? (
                <EmptyState
                    icon={ListMusic}
                    className='py-12'
                    title={search ? "No songs found" : "No songs yet"}
                    description={
                        search
                            ? `Nothing matched "${search}". Try a different search.`
                            : "Songs will appear here once available."
                    }
                />
            ) : (
                <>
                    <div
                        className={
                            viewMode === "grid"
                                ? "grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"
                                : "flex flex-col gap-2"
                        }
                    >
                        {visible.map((song) => {
                            const play = () => onPlay(filtered, filtered.indexOf(song))
                            return (
                                <SongRow
                                    key={song.id}
                                    song={song}
                                    variant={viewMode === "grid" ? "grid" : "list"}
                                    onPlay={play}
                                    actions={[
                                        {
                                            label: "Add to Queue",
                                            icon: ListMusic,
                                            onClick: () => browser.addToQueue(song),
                                        },
                                        {
                                            label: "Download",
                                            icon: Download,
                                            onClick: () => void downloadSong(song.id),
                                        },
                                    ]}
                                />
                            )
                        })}
                    </div>

                    {browser.isPaginated && (
                        <Pagination
                            page={browser.page}
                            totalPages={browser.totalPages}
                            onPageChange={browser.setPage}
                        />
                    )}
                </>
            )}
        </div>
    )
}
