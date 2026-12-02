export type PlaylistsTab = "mine" | "discover" | "following"

export const VALID_TABS: PlaylistsTab[] = ["mine", "discover", "following"]

export const TAB_LABELS: Record<PlaylistsTab, { title: string; subtitle: string; tab: string }> = {
    mine: {
        title: "My Playlists",
        subtitle: "Your collections, all in one place",
        tab: "My Playlists",
    },
    discover: {
        title: "Discover",
        subtitle: "Trending public playlists from the community",
        tab: "Discover",
    },
    following: {
        title: "Following",
        subtitle: "Playlists you're following",
        tab: "Following",
    },
}

export type PlaylistMembership = "all" | "owned" | "collaborating"
