import type { ArtistSortField, ArtistSortOptions } from "@/features/artists/api"
import type { SortSelectOption } from "@/shared/ui/sort-select"

export type ArtistsTab = "browse" | "following" | "youtube"
export type FollowingSource = "all" | "youtube" | "platform"
export type SortOrder = "asc" | "desc"

export const ARTISTS_TABS: ArtistsTab[] = ["browse", "following", "youtube"]

export const VALID_SORT_FIELDS: ArtistSortField[] = [
    "follower_count",
    "name",
    "monthly_listeners",
    "created_at",
    "plays",
]

export const FOLLOWING_SOURCE_OPTIONS: { value: FollowingSource; label: string }[] = [
    { value: "all", label: "All" },
    { value: "youtube", label: "YouTube" },
    { value: "platform", label: "Platform" },
]

export const ARTIST_SORT_OPTIONS: SortSelectOption[] = [
    { value: "follower_count:desc", label: "Most followed" },
    { value: "plays:desc", label: "Most played" },
    { value: "created_at:desc", label: "Recently added" },
    { value: "follower_count:asc", label: "Least followed" },
    { value: "name:asc", label: "Name A–Z" },
    { value: "name:desc", label: "Name Z–A" },
]

const SECTION_SORT: Record<string, ArtistSortOptions> = {
    popular: { sort_by: "monthly_listeners", order: "desc" },
    top: { sort_by: "plays", order: "desc" },
    most_followed: { sort_by: "follower_count", order: "desc" },
    recent: { sort_by: "created_at", order: "desc" },
}

export const TAB_LABELS: Record<ArtistsTab, { title: string; subtitle: string; tab: string }> = {
    browse: {
        tab: "Browse",
        title: "Browse",
        subtitle: "Discover artists from your music library",
    },
    following: { tab: "Following", title: "Following", subtitle: "Artists you're following" },
    youtube: {
        tab: "YouTube",
        title: "YouTube",
        subtitle: "Browse and import artists straight from YouTube",
    },
}

export const CONTENT_MOTION = {
    initial: { opacity: 0, y: 8 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -8 },
    transition: { duration: 0.2 },
}

export const ARTIST_GRID =
    "grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7"

/** "View all" link for a featured section. */
export function viewAllHrefFor(sectionKey: string): string {
    if (sectionKey === "suggested") return "/artists/suggested"
    const target = SECTION_SORT[sectionKey] ?? { sort_by: "follower_count", order: "desc" }
    return `/artists?sort_by=${target.sort_by}&order=${target.order}`
}

/** Document title for the artists page state. */
export function artistsPageTitle(
    tab: ArtistsTab,
    hasActiveSort: boolean,
    sortBy: ArtistSortField,
    order: SortOrder,
): string {
    if (tab === "following") return "Artists You Follow"
    if (tab === "youtube") return "YouTube Artists"
    if (!hasActiveSort) return "Discover Artists"
    switch (sortBy) {
        case "monthly_listeners":
            return "Popular Artists"
        case "plays":
            return "Your Top Artists"
        case "created_at":
            return "Recently Added Artists"
        case "name":
            return order === "asc" ? "Artists A–Z" : "Artists Z–A"
        default:
            return order === "asc" ? "Least Followed Artists" : "Most Followed Artists"
    }
}
