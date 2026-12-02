import { AddToPlaylistModal } from "@/features/playlists"
import { AlbumResults } from "@/features/search/components/search-results/album-results"
import { ArtistResults } from "@/features/search/components/search-results/artist-results"
import { PlaylistResults } from "@/features/search/components/search-results/playlist-results"
import { SongResults } from "@/features/search/components/search-results/song-results"
import { TopResultCard } from "@/features/search/components/search-results/top-result-card"
import { useAlbumFavoriteToggle } from "@/features/search/hooks/use-album-favorite-toggle"
import { useSearchResultActions } from "@/features/search/hooks/use-search-result-actions"
import type {
    SearchResults as SearchResultsData,
    SearchTopResult,
} from "@/features/search/types"
import type { Song } from "@/shared/types"
import type { MouseEvent } from "react"

interface SearchResultsProps {
    results: SearchResultsData
    viewMode: "grid" | "list"
    onViewModeChange: (view: "grid" | "list") => void
    selectedSongIds: string[]
    onToggleSelect: (id: string, e: MouseEvent, songs: Song[]) => void
    onToggleSelectAll: (ids: string[]) => void
    onPlaySongs: (songs: Song[], index: number) => void
    onPlayTopResult: (top: SearchTopResult) => void
    onPlayCollection: (playlistId: string) => Promise<Song[]>
    onPlayArtist: (name: string) => Promise<void>
    onAddToQueue: (song: Song) => void
    onQueueSongs: (songs: Song[]) => void
    onDownload: (id: string) => void
}

export function SearchResults({
    results,
    viewMode,
    onViewModeChange,
    selectedSongIds,
    onToggleSelect,
    onToggleSelectAll,
    onPlaySongs,
    onPlayTopResult,
    onPlayCollection,
    onPlayArtist,
    onAddToQueue,
    onQueueSongs,
    onDownload,
}: SearchResultsProps) {
    const { top_result: topResult, artists, albums, playlists, videos, songs } = results
    const actions = useSearchResultActions({
        onPlayTopResult,
        onPlayCollection,
        onPlayArtist,
        onQueueSongs,
    })
    const albumFavorites = useAlbumFavoriteToggle()

    return (
        <div className='flex flex-col gap-8'>
            {topResult && (
                <TopResultCard
                    top={topResult}
                    playingKey={actions.playingKey}
                    onPlay={actions.playTop}
                    onQueue={actions.queueTop}
                    onAddToPlaylist={actions.addTopToPlaylist}
                />
            )}

            {(songs.length > 0 || videos.length > 0) && (
                <SongResults
                    songs={songs}
                    viewMode={viewMode}
                    onViewModeChange={onViewModeChange}
                    selectedSongIds={selectedSongIds}
                    onToggleSelect={onToggleSelect}
                    onToggleSelectAll={onToggleSelectAll}
                    onPlaySongs={onPlaySongs}
                    onAddToQueue={onAddToQueue}
                    onDownload={onDownload}
                />
            )}

            {artists.length > 0 && (
                <ArtistResults
                    artists={artists}
                    playingKey={actions.playingKey}
                    onPlayArtist={(key, name) => void actions.playArtist(key, name)}
                />
            )}

            {albums.length > 0 && (
                <AlbumResults
                    albums={albums}
                    playingKey={actions.playingKey}
                    favoritedIds={albumFavorites.favoritedIds}
                    onPlayCollection={(key, id) => void actions.playCollection(key, id)}
                    onToggleFavorite={albumFavorites.toggle}
                />
            )}

            {playlists.length > 0 && (
                <PlaylistResults
                    playlists={playlists}
                    playingKey={actions.playingKey}
                    onPlayCollection={(key, id) => void actions.playCollection(key, id)}
                />
            )}

            {actions.playlistTarget && (
                <AddToPlaylistModal
                    songs={actions.playlistTarget}
                    onClose={() => actions.setPlaylistTarget(null)}
                />
            )}
        </div>
    )
}
