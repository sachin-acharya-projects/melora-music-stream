import { useAuth } from "@/hooks/useAuth"
import { usePlayerStore } from "@/hooks/usePlayer"
import MobileTabBar from "@/legacy/components/mobile-nav/mobile-tab-bar"
import MobileHeader from "@/legacy/components/mobile-nav/mobile-header"
import Home from "@/legacy/pages/Home"
import Login from "@/legacy/pages/Login"
import AuthCallback from "@/pages/AuthCallback"
import NowPlaying from "@/legacy/pages/NowPlaying"
import Playlists from "@/legacy/pages/Playlists"
import Profile from "@/legacy/pages/Profile"
import Queue from "@/legacy/pages/Queue"
import SharedPlaylist from "@/pages/SharedPlaylist"
import Radio from "@/legacy/pages/Radio"
import Artists from "@/legacy/pages/Artists"
import ArtistAlbum from "@/legacy/pages/ArtistAlbum"
import ArtistProfile from "@/legacy/pages/ArtistProfile"
import ArtistRecentlyPlayed from "@/legacy/pages/ArtistRecentlyPlayed"
import ArtistsSuggested from "@/legacy/pages/ArtistsSuggested"
import History from "@/legacy/pages/History"
import RecentlyPlayed from "@/legacy/pages/RecentlyPlayed"
import Notifications from "@/legacy/pages/Notifications"
import NotificationSettings from "@/legacy/pages/NotificationSettings"
import Recommendations from "@/legacy/pages/Recommendations"
import Stats from "@/legacy/pages/Stats"
import MyAlbums from "@/legacy/pages/MyAlbums"
import AlbumDetail from "@/legacy/pages/AlbumDetail"
import AdminDashboard from "@/legacy/pages/admin/AdminDashboard"
import AdminArtists from "@/legacy/pages/admin/AdminArtists"
import AdminSongs from "@/legacy/pages/admin/AdminSongs"
import AdminUsers from "@/legacy/pages/admin/AdminUsers"
import AdminBugs from "@/legacy/pages/admin/AdminBugs"
import ReportedBugs from "@/legacy/pages/ReportedBugs"
import AdminRoute from "@/legacy/components/admin/admin-route"
import { BUG_REPORTER_ENABLED, API_BASE_URL } from "@/config"
import { authService } from "@/services/auth.service"
import { getFailedNetworkRequests } from "@/utils/api/http"
import { BugReporter } from "@sachin-acharya-projects/bug-reporter"
import { useEffect } from "react"
import { Route, Routes, Navigate } from "react-router-dom"
import { ToastContainer } from "react-toastify"
import "react-toastify/dist/ReactToastify.css"
import AudioPlayer from "@/legacy/components/audio-player/audio-player"
import Background from "@/legacy/components/background/background"
import Navbar from "@/legacy/components/navbar/navbar"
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

function LegacyAppContent() {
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
                            ? "pt-safe-overlay pb-44 md:pb-0"
                            : "pt-safe-overlay pb-24 md:pb-0"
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
                            Authorization: `Bearer ${authService.getAccessToken()}`,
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

export default LegacyAppContent
