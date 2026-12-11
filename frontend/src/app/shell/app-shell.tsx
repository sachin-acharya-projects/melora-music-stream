import "react-toastify/dist/ReactToastify.css"

import { lazy, Suspense, useEffect } from "react"
import { useLocation } from "react-router-dom"
import { ToastContainer } from "react-toastify"

import { AppRoutes } from "@/app/router/routes"
import { Background } from "@/app/shell/background"
import { MobileHeader } from "@/app/shell/mobile-header"
import { MobileTabBar } from "@/app/shell/mobile-tab-bar"
import { Navbar } from "@/app/shell/navbar"
import { useAuth } from "@/features/auth"
import { AudioPlayer, usePlayerStore } from "@/features/player"
import { useApplyTheme, useThemeStore } from "@/features/theme"
import { BUG_REPORTER_ENABLED } from "@/shared/config"
import { cn } from "@/shared/lib/cn"
import { ErrorBoundary } from "@/shared/ui/error-boundary"
import { FullPageSpinner } from "@/shared/ui/full-page-spinner"

// The bug reporter (screenshot capture etc.) is heavy and optional: load it on demand.
const BugReporterWidget = BUG_REPORTER_ENABLED
    ? lazy(() => import("@/features/bug-reports").then((m) => ({ default: m.BugReporterWidget })))
    : null

export function AppShell() {
    const initialize = usePlayerStore((s) => s.initialize)
    const hasCurrentSong = usePlayerStore((s) => s.currentSong !== null)
    const mode = useThemeStore((s) => s.mode)
    const { isAuthenticated, isLoading } = useAuth()
    const { pathname } = useLocation()

    useApplyTheme()

    useEffect(() => {
        if (isAuthenticated) void initialize()
    }, [initialize, isAuthenticated])

    if (isLoading) return <FullPageSpinner />

    return (
        <section>
            {isAuthenticated && <Navbar />}
            {isAuthenticated && <MobileHeader />}
            {isAuthenticated && <MobileTabBar />}
            <Background />
            <main
                className={cn(
                    isAuthenticated && "pt-safe-overlay px-3 md:px-6 md:pt-20 md:pb-0 lg:px-8",
                    isAuthenticated &&
                        (hasCurrentSong ? "pb-player-clearance" : "pb-tabbar-clearance"),
                )}
            >
                {/* A crashing page shows an error panel; navigating away resets it. */}
                <ErrorBoundary resetKey={pathname}>
                    <Suspense fallback={<FullPageSpinner />}>
                        <AppRoutes />
                    </Suspense>
                </ErrorBoundary>
            </main>
            {isAuthenticated && <AudioPlayer />}
            {isAuthenticated && BugReporterWidget && (
                <Suspense fallback={null}>
                    <BugReporterWidget />
                </Suspense>
            )}
            <ToastContainer
                position='bottom-right'
                autoClose={3000}
                hideProgressBar={false}
                newestOnTop
                closeOnClick
                rtl={false}
                pauseOnFocusLoss
                draggable
                pauseOnHover
                theme={mode === "dark" ? "dark" : "light"}
            />
        </section>
    )
}
