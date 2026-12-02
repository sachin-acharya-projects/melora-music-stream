import type { useHomeSearch } from "@/features/home/hooks/use-home-search"
import type { useSearchPlayback } from "@/features/home/hooks/use-search-playback"
import type { useSelectionActions } from "@/features/home/hooks/use-selection-actions"
import { HomeNotice } from "@/features/home/components/home-notice"
import { usePlayerStore } from "@/features/player"
import { SearchResults } from "@/features/search"
import { useThemeStore } from "@/features/theme"
import { downloadSong } from "@/shared/lib/download"
import { MESSAGES } from "@/shared/lib/messages"
import { ErrorState } from "@/shared/ui/error-state"
import { Spinner } from "@/shared/ui/spinner"
import { Search } from "lucide-react"
import { toast } from "react-toastify"

interface HomeSearchResultsProps {
    search: ReturnType<typeof useHomeSearch>
    playback: ReturnType<typeof useSearchPlayback>
    selection: ReturnType<typeof useSelectionActions>
}

/** Search results area: loading, error with retry, no results, or the results. */
export function HomeSearchResults({ search, playback, selection }: HomeSearchResultsProps) {
    const viewMode = useThemeStore((s) => s.viewMode)
    const setViewMode = useThemeStore((s) => s.setViewMode)
    const addToNowPlaying = usePlayerStore((s) => s.addToQueue)
    const { query, result } = search

    if (query.isLoading) {
        return (
            <div className='flex justify-center py-20'>
                <Spinner className='text-primary-hover h-10 w-10' />
            </div>
        )
    }
    if (query.isError) {
        return (
            <ErrorState
                title='Search failed'
                description='Please try again.'
                className='pt-8'
                onRetry={() => void query.refetch()}
            />
        )
    }
    if (!search.activeQuery) return null
    if (!result || !search.hasResults) {
        return (
            <div className='-mt-4'>
                <HomeNotice icon={Search} title='No results found'>
                    Nothing matched "{search.searchQuery}". Try a different search.
                </HomeNotice>
            </div>
        )
    }

    return (
        <SearchResults
            results={result}
            viewMode={viewMode}
            onViewModeChange={setViewMode}
            selectedSongIds={selection.selectedSongIds}
            onToggleSelect={selection.toggleSelect}
            onToggleSelectAll={selection.toggleSelectAll}
            onPlaySongs={playback.playSongs}
            onPlayTopResult={playback.playTopResult}
            onPlayCollection={playback.playCollection}
            onPlayArtist={playback.playArtist}
            onAddToQueue={(song) => {
                addToNowPlaying(song)
                toast.success(MESSAGES.QUEUE_ADDED)
            }}
            onQueueSongs={(songs) => {
                songs.forEach((song) => addToNowPlaying(song))
                toast.success(`Added ${songs.length} songs to queue`)
            }}
            onDownload={(id) => void downloadSong(id)}
        />
    )
}
