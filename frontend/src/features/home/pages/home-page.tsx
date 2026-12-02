import { HomeFeed } from "@/features/home/components/home-feed"
import { HomeSearchResults } from "@/features/home/components/home-search-results"
import { useHomeSearch } from "@/features/home/hooks/use-home-search"
import { useSearchPlayback } from "@/features/home/hooks/use-search-playback"
import { useSelectionActions } from "@/features/home/hooks/use-selection-actions"
import { BulkActionBar } from "@/features/playlists"
import { SearchForm } from "@/features/search"
import { useTitle } from "@/shared/hooks/use-title"

export default function HomePage() {
    useTitle("Melora Music")
    const playback = useSearchPlayback()
    const search = useHomeSearch()
    const songs = search.result?.songs ?? []
    const selection = useSelectionActions(songs)
    const isBrowsing = !search.searchQuery && !search.query.isLoading && !search.query.isError

    return (
        <div className='mx-auto flex w-full max-w-none flex-col items-center gap-8 md:gap-10'>
            <div className='flex w-full flex-col items-center gap-4 px-4 pt-2 md:pt-20'>
                <h1 className='text-center text-3xl font-bold text-shadow-md md:text-4xl dark:text-white'>
                    <span className='text-primary'>Melora</span> Music
                </h1>
                <p className='text-center text-fg-muted'>
                    Search, discover, and stream your favorite music
                </p>
                <SearchForm
                    value={search.searchQuery}
                    onValueChange={search.setSearchQuery}
                    onSearch={(q) => {
                        search.submit(q)
                        selection.clearSelection()
                    }}
                    isLoading={search.query.isLoading}
                    isRefreshing={search.query.isFetching}
                    cached={(search.result?.cached ?? false) && !!search.activeQuery}
                    onRefresh={search.refresh}
                    suggestions={search.suggestions}
                    recentSearches={search.recentSearches}
                />
            </div>

            <div className='w-full px-4 pb-page-end'>
                {isBrowsing ? (
                    <HomeFeed playSongs={playback.playSongs} />
                ) : (
                    <HomeSearchResults search={search} playback={playback} selection={selection} />
                )}
            </div>

            <BulkActionBar
                isVisible={selection.selectedSongIds.length > 0}
                selectedCount={selection.selectedSongIds.length}
                totalCount={songs.length}
                onSelectAll={() => selection.toggleSelectAll(songs.map((v) => v.id))}
                onPlay={selection.playSelected}
                playlists={selection.playlistOptions}
                playlistValue={selection.playlistInput}
                onPlaylistValueChange={selection.setPlaylistInput}
                onAddToPlaylist={selection.addToPlaylist}
                isPlaylistLoading={selection.isPlaylistLoading}
                onAddToQueue={selection.addToDownloadQueue}
                onDownload={selection.downloadNow}
                onClear={selection.clearSelection}
            />
        </div>
    )
}
