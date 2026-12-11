import type { ReactNode } from "react"

import { ArtistSection } from "@/features/artists/components/artist-section"
import { PageSpinner } from "@/features/artists/components/artists-browser/page-spinner"
import type { ArtistsPageController } from "@/features/artists/hooks/use-artists-page"
import { viewAllHrefFor } from "@/features/artists/lib/artists-page-config"
import { QueryState } from "@/shared/ui/query-state"

export function FeaturedArtistSections({
    page,
    empty,
}: {
    page: ArtistsPageController
    empty: ReactNode
}) {
    const { featured, imports } = page
    const sections = featured.data?.sections ?? []
    return (
        <QueryState
            query={featured}
            loading={<PageSpinner />}
            isEmpty={sections.length === 0}
            empty={empty}
        >
            {sections.map((section) => {
                const suggested = section.key === "suggested"
                return (
                    <ArtistSection
                        key={section.key}
                        title={section.title}
                        artists={section.items}
                        onFollow={(artist) => void page.follow(artist)}
                        isFollowing={page.isFollowPending}
                        onImport={suggested ? (a) => void imports.importSuggested(a) : undefined}
                        importingIds={suggested ? imports.importingIds : undefined}
                        importedIds={suggested ? imports.importedIds : undefined}
                        viewAllHref={viewAllHrefFor(section.key)}
                    />
                )
            })}
        </QueryState>
    )
}
