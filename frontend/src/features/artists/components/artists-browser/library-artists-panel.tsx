import { Mic2, Users } from "lucide-react"

import { ArtistGrid } from "@/features/artists/components/artists-browser/artist-grid"
import { FeaturedArtistSections } from "@/features/artists/components/artists-browser/featured-artist-sections"
import { FollowingSourceFilter } from "@/features/artists/components/artists-browser/following-source-filter"
import { LoadMoreButton } from "@/features/artists/components/artists-browser/load-more-button"
import { PageSpinner } from "@/features/artists/components/artists-browser/page-spinner"
import type { ArtistsPageController } from "@/features/artists/hooks/use-artists-page"
import { EmptyState } from "@/shared/ui/empty-state"
import { QueryState } from "@/shared/ui/query-state"

/** Browse and Following tabs. */
export function LibraryArtistsPanel({ page }: { page: ArtistsPageController }) {
    const { url, browse, following, isFiltering } = page
    const isFollowingTab = url.tab === "following"

    const empty = (
        <EmptyState
            icon={isFollowingTab ? Users : Mic2}
            className='py-16'
            title={
                isFiltering
                    ? "No artists found"
                    : isFollowingTab
                      ? "Not following anyone yet"
                      : "No artists yet"
            }
            description={
                isFiltering
                    ? `Nothing matched "${page.query}". Try a different search.`
                    : isFollowingTab
                      ? "Follow artists to see them here"
                      : "Artists appear here once songs are added to your library"
            }
        />
    )

    const artists = isFollowingTab
        ? (following.data ?? [])
        : (browse.data?.pages.flatMap((p) => p.items) ?? [])
    const query = isFollowingTab ? following : browse

    return (
        <>
            {isFollowingTab && (
                <FollowingSourceFilter
                    value={page.followingSource}
                    onChange={page.setFollowingSource}
                />
            )}
            {page.showFeatured ? (
                <FeaturedArtistSections page={page} empty={empty} />
            ) : (
                <>
                    <QueryState
                        query={query}
                        loading={<PageSpinner />}
                        isEmpty={artists.length === 0}
                        empty={empty}
                    >
                        {url.hasActiveSort && browse.data?.pages[0] && (
                            <p className='text-fg-muted mb-3 text-sm'>
                                {browse.data.pages[0].total.toLocaleString()} artists
                            </p>
                        )}
                        <ArtistGrid
                            artists={artists}
                            onFollow={(artist) => void page.follow(artist)}
                            isFollowing={page.isFollowPending}
                        />
                    </QueryState>

                    {url.tab === "browse" && !isFiltering && browse.hasNextPage && (
                        <LoadMoreButton
                            onClick={() => void browse.fetchNextPage()}
                            isLoading={browse.isFetchingNextPage}
                        />
                    )}
                </>
            )}
        </>
    )
}
