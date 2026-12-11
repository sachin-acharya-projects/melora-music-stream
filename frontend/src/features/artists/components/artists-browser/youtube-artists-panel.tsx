import { Search, Youtube } from "lucide-react"

import { ArtistGrid } from "@/features/artists/components/artists-browser/artist-grid"
import { LoadMoreButton } from "@/features/artists/components/artists-browser/load-more-button"
import { PageSpinner } from "@/features/artists/components/artists-browser/page-spinner"
import { YouTubeArtistCard } from "@/features/artists/components/youtube-artist-card"
import type { ArtistsPageController } from "@/features/artists/hooks/use-artists-page"
import { ARTIST_GRID } from "@/features/artists/lib/artists-page-config"
import { EmptyState } from "@/shared/ui/empty-state"
import { QueryState } from "@/shared/ui/query-state"

/** YouTube tab: imported YouTube artists, or YouTube search results while searching. */
export function YouTubeArtistsPanel({ page }: { page: ArtistsPageController }) {
    const { youtubeLibrary, youtube, imports } = page

    if (!page.debouncedQuery) {
        const artists = youtubeLibrary.data?.pages.flatMap((p) => p.items) ?? []
        return (
            <QueryState
                query={youtubeLibrary}
                loading={<PageSpinner />}
                isEmpty={artists.length === 0}
                empty={
                    <EmptyState
                        icon={Youtube}
                        className='py-16'
                        title='No YouTube artists yet'
                        description='Search above to find artists on YouTube and import their channels to browse and play their songs.'
                    />
                }
            >
                <p className='text-fg-muted mb-4 text-sm'>
                    Artists imported from YouTube across the library. Search above to find and
                    import more.
                </p>
                <ArtistGrid
                    artists={artists}
                    onFollow={(artist) => void page.follow(artist)}
                    isFollowing={page.isFollowPending}
                />
                {youtubeLibrary.hasNextPage && (
                    <LoadMoreButton
                        onClick={() => void youtubeLibrary.fetchNextPage()}
                        isLoading={youtubeLibrary.isFetchingNextPage}
                    />
                )}
            </QueryState>
        )
    }

    const results = youtube.data?.items ?? []
    return (
        <QueryState
            query={youtube}
            loading={<PageSpinner />}
            isEmpty={results.length === 0}
            empty={
                <EmptyState
                    icon={Search}
                    className='py-16'
                    title='No artists found'
                    description={`Nothing matched "${page.query}". Try a different search.`}
                />
            }
        >
            <div className={ARTIST_GRID}>
                {results.map((artist) => (
                    <YouTubeArtistCard
                        key={artist.channel_id}
                        artist={artist}
                        isImporting={imports.importingIds.has(artist.channel_id)}
                        onOpen={(a) => void imports.openYouTubeArtist(a)}
                    />
                ))}
            </div>
        </QueryState>
    )
}
