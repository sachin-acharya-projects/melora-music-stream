import { AuthProvider } from "@/features/auth/components/auth-provider"
import { useAuth } from "@/features/auth/hooks/use-auth"
import { usePlayerStore } from "@/features/player/store"
import { MobileTabBar } from "@/app/shell/mobile-tab-bar"
import { MobileHeader } from "@/app/shell/mobile-header"
import Home from "@/features/home/pages/home-page"
import Login from "@/features/auth/pages/login-page"
import AuthCallback from "@/features/auth/pages/auth-callback-page"
import NowPlaying from "@/features/player/pages/now-playing-page"
import Playlists from "@/features/playlists/pages/playlists-page"
import Profile from "@/features/profile/pages/profile-page"
import Queue from "@/features/queue/pages/queue-page"
import SharedPlaylist from "@/features/sharing/pages/shared-playlist-page"
import Radio from "@/features/radio/pages/radio-page"
import Artists from "@/features/artists/pages/artists-page"
import ArtistAlbum from "@/features/artists/pages/artist-album-page"
import ArtistProfile from "@/features/artists/pages/artist-profile-page"
import ArtistRecentlyPlayed from "@/features/artists/pages/artist-recently-played-page"
import ArtistsSuggested from "@/features/artists/pages/suggested-artists-page"
import History from "@/features/history/pages/history-page"
import RecentlyPlayed from "@/features/library/pages/recently-played-page"
import Notifications from "@/features/notifications/pages/notifications-page"
import NotificationSettings from "@/features/notifications/pages/notification-settings-page"
import Recommendations from "@/features/discover/pages/recommendations-page"
import Stats from "@/features/stats/pages/stats-page"
import MyAlbums from "@/features/library/pages/my-albums-page"
import NewReleases from "@/features/discover/pages/new-releases-page"
import AlbumDetail from "@/features/albums/pages/album-detail-page"
import AdminDashboard from "@/features/admin/pages/admin-dashboard-page"
import AdminArtists from "@/features/admin/pages/admin-artists-page"
import AdminSongs from "@/features/admin/pages/admin-songs-page"
import AdminUsers from "@/features/admin/pages/admin-users-page"
import AdminBugs from "@/features/admin/pages/admin-bugs-page"
import ReportedBugs from "@/features/bug-reports/pages/reported-bugs-page"
import { AdminRoute } from "@/app/router/admin-route"
import { BUG_REPORTER_ENABLED, API_BASE_URL } from "@/shared/config"
import { tokenStorage } from "@/shared/api/token-storage"
import { getFailedNetworkRequests } from "@/shared/api/http"
import { BugReporter } from "@sachin-acharya-projects/bug-reporter"
import { useEffect } from "react"
import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom"
import { ToastContainer } from "react-toastify"
import "react-toastify/dist/ReactToastify.css"
import { AudioPlayer } from "@/features/player/components/audio-player"
import { Background } from "@/app/shell/background"
import { Navbar } from "@/app/shell/navbar"
import { Loader2 } from "lucide-react"

function ProtectedRoute({ children }: { children: React.ReactNode }) {
    const { isAuthenticated, isLoading } = useAuth()

    if (isLoading) {
        return (
            <div className='flex min-h-screen items-center justify-center'>
                <Loader2 className='h-8 w-8 animate-spin text-red-500' />
            </div>
        )
    }

    if (!isAuthenticated) {
        return <Navigate to='/login' replace />
    }

    return <>{children}</>
}

function PublicOnlyRoute({ children }: { children: React.ReactNode }) {
    const { isAuthenticated, isLoading } = useAuth()

    if (isLoading) {
        return (
            <div className='flex min-h-screen items-center justify-center'>
                <Loader2 className='h-8 w-8 animate-spin text-red-500' />
            </div>
        )
    }

    if (isAuthenticated) {
        return <Navigate to='/' replace />
    }

    return <>{children}</>
}

function AppContent() {
    const initialize = usePlayerStore((s) => s.initialize)
    const currentSong = usePlayerStore((s) => s.currentSong)
    const { isAuthenticated, isLoading } = useAuth()

    useEffect(() => {
        if (isAuthenticated) {
            initialize()
        }
    }, [initialize, isAuthenticated])

    if (isLoading) {
        return (
            <div className='flex min-h-screen items-center justify-center'>
                <Loader2 className='h-8 w-8 animate-spin text-red-500' />
            </div>
        )
    }

    return (
            <section>
                {isAuthenticated && <Navbar />}
                {isAuthenticated && <MobileHeader />}
                {isAuthenticated && <MobileTabBar />}
                <Background />
                <main
                    className={
                        isAuthenticated
                            ? currentSong
                                ? "pt-safe-overlay px-3 pb-44 md:px-6 lg:px-8 md:pt-20 md:pb-0"
                                : "pt-safe-overlay px-3 pb-24 md:px-6 lg:px-8 md:pt-20 md:pb-0"
                            : ""
                    }
                >
                <Routes>
                    <Route
                        path='/login'
                        element={
                            <PublicOnlyRoute>
                                <Login />
                            </PublicOnlyRoute>
                        }
                    />
                    <Route path='/auth/callback' element={<AuthCallback />} />
                    <Route path='/s/:token' element={<SharedPlaylist />} />
                    <Route
                        path='/'
                        element={
                            <ProtectedRoute>
                                <Home />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path='/playlists'
                        element={
                            <ProtectedRoute>
                                <Playlists />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path='/artists'
                        element={
                            <ProtectedRoute>
                                <Artists />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path='/artists/suggested'
                        element={
                            <ProtectedRoute>
                                <ArtistsSuggested />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path='/artists/:slug'
                        element={
                            <ProtectedRoute>
                                <ArtistProfile />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path='/artists/:slug/recently-played'
                        element={
                            <ProtectedRoute>
                                <ArtistRecentlyPlayed />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path='/artists/:slug/album/:albumKey'
                        element={
                            <ProtectedRoute>
                                <ArtistAlbum />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path='/recommendations'
                        element={
                            <ProtectedRoute>
                                <Recommendations />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path='/albums'
                        element={
                            <ProtectedRoute>
                                <MyAlbums />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path='/new-releases'
                        element={
                            <ProtectedRoute>
                                <NewReleases />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path='/albums/:browseId'
                        element={
                            <ProtectedRoute>
                                <AlbumDetail />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path='/history'
                        element={
                            <ProtectedRoute>
                                <History />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path='/recently-played'
                        element={
                            <ProtectedRoute>
                                <RecentlyPlayed />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path='/stats'
                        element={
                            <ProtectedRoute>
                                <Stats />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path='/radio'
                        element={
                            <ProtectedRoute>
                                <Radio />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path='/queue'
                        element={
                            <ProtectedRoute>
                                <Queue />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path='/now-playing'
                        element={
                            <ProtectedRoute>
                                <NowPlaying />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path='/profile'
                        element={
                            <ProtectedRoute>
                                <Profile />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path='/notifications'
                        element={
                            <ProtectedRoute>
                                <Notifications />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path='/notifications/settings'
                        element={
                            <ProtectedRoute>
                                <NotificationSettings />
                            </ProtectedRoute>
                        }
                    />
                    {BUG_REPORTER_ENABLED && (
                        <Route
                            path='/report-bugs'
                            element={
                                <ProtectedRoute>
                                    <ReportedBugs />
                                </ProtectedRoute>
                            }
                        />
                    )}
                    <Route
                        path='/admin'
                        element={
                            <AdminRoute>
                                <AdminDashboard />
                            </AdminRoute>
                        }
                    />
                    <Route
                        path='/admin/artists'
                        element={
                            <AdminRoute>
                                <AdminArtists />
                            </AdminRoute>
                        }
                    />
                    <Route
                        path='/admin/songs'
                        element={
                            <AdminRoute>
                                <AdminSongs />
                            </AdminRoute>
                        }
                    />
                    <Route
                        path='/admin/users'
                        element={
                            <AdminRoute>
                                <AdminUsers />
                            </AdminRoute>
                        }
                    />
                    {BUG_REPORTER_ENABLED && (
                        <Route
                            path='/admin/bugs'
                            element={
                                <AdminRoute>
                                    <AdminBugs />
                                </AdminRoute>
                            }
                        />
                    )}
                    <Route path='*' element={<Navigate to='/' replace />} />
                </Routes>
            </main>
            {isAuthenticated && <AudioPlayer />}
            {isAuthenticated && BUG_REPORTER_ENABLED && (
                <BugReporter
                    config={{
                        apiBaseUrl: API_BASE_URL,
                        getAuthHeaders: () => ({
                            Authorization: `Bearer ${tokenStorage.getAccessToken()}`,
                        }),
                        getNetworkContext: () => ({
                            failed_requests: getFailedNetworkRequests(),
                        }),
                    }}
                />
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
                theme='light'
            />
        </section>
    )
}

export default function App() {
    return (
        <BrowserRouter>
            <AuthProvider>
                <AppContent />
            </AuthProvider>
        </BrowserRouter>
    )
}
