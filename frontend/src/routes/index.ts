/**
 * Central route mapper for the Melora web frontend.
 *
 * All navigation (Link, navigate, Navigate), pathname comparisons, share
 * links, hard redirects, and OAuth callback construction resolve through
 * this module. Changing a URL = edit here once.
 *
 * Usage rules:
 * - Inside React Router (Link / navigate / Navigate / Route path): use
 *   `routePaths.*` (logical paths, no prefix — basename applies them).
 * - Outside the router (window.location, share URLs, server redirects):
 *   use `absolutePath(routePaths.*)`.
 * - API endpoints live in `@/utils/api/endpoints` and are NOT affected.
 */

/** URL prefix for the legacy UI. Single place to change. */
export const LEGACY_BASE = "/legacy"

/** Which UI flavor is served at the canonical URL. Both trees share the same paths;
 *  the runtime switch is `user.privacy_settings.legacy_ui` (default false → new UI). */
export type UiFlavor = "legacy" | "current"

export const ACTIVE_UI: UiFlavor = "current"

/** UI-agnostic logical route paths (no prefix) — single source of truth. */
export const routePaths = {
    home: "/",
    login: "/login",
    authCallback: "/auth/callback",
    sharedPlaylist: (token: string) => `/s/${token}`,
    playlists: "/playlists",
    artists: "/artists",
    artistsSuggested: "/artists/suggested",
    artist: (slug: string) => `/artists/${slug}`,
    artistRecentlyPlayed: (slug: string) => `/artists/${slug}/recently-played`,
    artistAlbum: (slug: string, albumKey: string) => `/artists/${slug}/album/${albumKey}`,
    recommendations: "/recommendations",
    albums: "/albums",
    album: (browseId: string) => `/albums/${encodeURIComponent(browseId)}`,
    history: "/history",
    recentlyPlayed: "/recently-played",
    stats: "/stats",
    radio: "/radio",
    queue: "/queue",
    nowPlaying: "/now-playing",
    profile: "/profile",
    notifications: "/notifications",
    notificationSettings: "/notifications/settings",
    reportBugs: "/report-bugs",
    admin: "/admin",
    adminArtists: "/admin/artists",
    adminSongs: "/admin/songs",
    adminUsers: "/admin/users",
    adminBugs: "/admin/bugs",
} as const

/** Prefix for the active UI in absolute browser URLs (window.location, share links). */
export function uiBase(ui: UiFlavor = ACTIVE_UI): string {
    return ui === "legacy" ? LEGACY_BASE : ""
}

/**
 * Absolute path for the browser (includes /legacy when active UI is legacy).
 * Use for window.location, share-link construction, and any URL that leaves React Router.
 */
export function absolutePath(logicalPath: string, ui: UiFlavor = ACTIVE_UI): string {
    const base = uiBase(ui)
    if (!logicalPath || logicalPath === "/") {
        return base || "/"
    }
    const normalized = logicalPath.startsWith("/") ? logicalPath : `/${logicalPath}`
    return `${base}${normalized}`
}

/** React Router basename — keeps navigate/Link/Route using logical paths. */
export const routerBasename = uiBase() || undefined
