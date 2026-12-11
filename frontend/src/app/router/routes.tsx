import { type ComponentType, lazy, type LazyExoticComponent } from "react"
import { Navigate, Route, Routes } from "react-router-dom"

import { type RouteAccess, RouteGuard } from "@/app/router/guards"
import { BUG_REPORTER_ENABLED } from "@/shared/config"

// Pages are the router's entry points, so they are lazy-loaded directly from
// their feature's pages/ folder (one chunk per page) rather than through the
// feature's index.ts, which would pull every page into the main bundle.
const page = (load: () => Promise<{ default: ComponentType }>) => lazy(load)

interface AppRoute {
    path: string
    access: RouteAccess
    Component: LazyExoticComponent<ComponentType>
    enabled?: boolean
}

const APP_ROUTES: AppRoute[] = [
    {
        path: "/login",
        access: "public-only",
        Component: page(() => import("@/features/auth/pages/login-page")),
    },
    {
        path: "/auth/callback",
        access: "public",
        Component: page(() => import("@/features/auth/pages/auth-callback-page")),
    },
    {
        path: "/s/:token",
        access: "public",
        Component: page(() => import("@/features/sharing/pages/shared-playlist-page")),
    },
    {
        path: "/",
        access: "protected",
        Component: page(() => import("@/features/home/pages/home-page")),
    },
    {
        path: "/playlists",
        access: "protected",
        Component: page(() => import("@/features/playlists/pages/playlists-page")),
    },
    {
        path: "/artists",
        access: "protected",
        Component: page(() => import("@/features/artists/pages/artists-page")),
    },
    {
        path: "/artists/suggested",
        access: "protected",
        Component: page(() => import("@/features/artists/pages/suggested-artists-page")),
    },
    {
        path: "/artists/:slug",
        access: "protected",
        Component: page(() => import("@/features/artists/pages/artist-profile-page")),
    },
    {
        path: "/artists/:slug/recently-played",
        access: "protected",
        Component: page(() => import("@/features/artists/pages/artist-recently-played-page")),
    },
    {
        path: "/artists/:slug/album/:albumKey",
        access: "protected",
        Component: page(() => import("@/features/artists/pages/artist-album-page")),
    },
    {
        path: "/recommendations",
        access: "protected",
        Component: page(() => import("@/features/discover/pages/recommendations-page")),
    },
    {
        path: "/albums",
        access: "protected",
        Component: page(() => import("@/features/library/pages/my-albums-page")),
    },
    {
        path: "/new-releases",
        access: "protected",
        Component: page(() => import("@/features/discover/pages/new-releases-page")),
    },
    {
        path: "/albums/:browseId",
        access: "protected",
        Component: page(() => import("@/features/albums/pages/album-detail-page")),
    },
    {
        path: "/history",
        access: "protected",
        Component: page(() => import("@/features/history/pages/history-page")),
    },
    {
        path: "/recently-played",
        access: "protected",
        Component: page(() => import("@/features/library/pages/recently-played-page")),
    },
    {
        path: "/stats",
        access: "protected",
        Component: page(() => import("@/features/stats/pages/stats-page")),
    },
    {
        path: "/radio",
        access: "protected",
        Component: page(() => import("@/features/radio/pages/radio-page")),
    },
    {
        path: "/queue",
        access: "protected",
        Component: page(() => import("@/features/queue/pages/queue-page")),
    },
    {
        path: "/now-playing",
        access: "protected",
        Component: page(() => import("@/features/player/pages/now-playing-page")),
    },
    {
        path: "/profile",
        access: "protected",
        Component: page(() => import("@/features/profile/pages/profile-page")),
    },
    {
        path: "/notifications",
        access: "protected",
        Component: page(() => import("@/features/notifications/pages/notifications-page")),
    },
    {
        path: "/notifications/settings",
        access: "protected",
        Component: page(() => import("@/features/notifications/pages/notification-settings-page")),
    },
    {
        path: "/report-bugs",
        access: "protected",
        enabled: BUG_REPORTER_ENABLED,
        Component: page(() => import("@/features/bug-reports/pages/reported-bugs-page")),
    },
    {
        path: "/admin",
        access: "admin",
        Component: page(() => import("@/features/admin/pages/admin-dashboard-page")),
    },
    {
        path: "/admin/artists",
        access: "admin",
        Component: page(() => import("@/features/admin/pages/admin-artists-page")),
    },
    {
        path: "/admin/songs",
        access: "admin",
        Component: page(() => import("@/features/admin/pages/admin-songs-page")),
    },
    {
        path: "/admin/users",
        access: "admin",
        Component: page(() => import("@/features/admin/pages/admin-users-page")),
    },
    {
        path: "/admin/bugs",
        access: "admin",
        enabled: BUG_REPORTER_ENABLED,
        Component: page(() => import("@/features/admin/pages/admin-bugs-page")),
    },
]

export function AppRoutes() {
    return (
        <Routes>
            {APP_ROUTES.filter((route) => route.enabled !== false).map(
                ({ path, access, Component }) => (
                    <Route
                        key={path}
                        path={path}
                        element={
                            <RouteGuard access={access}>
                                <Component />
                            </RouteGuard>
                        }
                    />
                ),
            )}
            <Route path='*' element={<Navigate to='/' replace />} />
        </Routes>
    )
}
