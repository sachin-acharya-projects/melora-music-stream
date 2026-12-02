import Avatar from "@/components/ui/avatar/avatar"
import { BUG_REPORTER_ENABLED } from "@/config"
import { useAuth } from "@/hooks/useAuth"
import { useUnreadCount } from "@/hooks/useNotifications"
import { useQueueStore } from "@/hooks/useQueue"
import { useThemeStore } from "@/hooks/useTheme"
import { usePwaInstall } from "@/hooks/usePwaInstall"
import { cn } from "@/lib/utils"
import { routePaths } from "@/routes"
import {
    BarChart3,
    Bell,
    Bug,
    Disc3,
    Download,
    History,
    Home,
    ListEnd,
    ListMusic,
    Mic2,
    Moon,
    Music2,
    Radio as RadioIcon,
    Settings,
    Shield,
    Sun,
    User,
    LogOut,
} from "lucide-react"
import { useState } from "react"
import { Link, useLocation } from "react-router-dom"

function navLinkClass(active: boolean) {
    return cn(
        "hidden cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors duration-[150ms] md:flex",
        active ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-surface-2",
    )
}

export default function Navbar() {
    const mode = useThemeStore((state) => state.mode)
    const toggleTheme = useThemeStore((state) => state.toggleMode)
    const queue = useQueueStore((state) => state.queue)
    const location = useLocation()
    const { user, logout } = useAuth()
    const [showUserMenu, setShowUserMenu] = useState(false)
    const { canInstall, promptInstall } = usePwaInstall()
    const { data: unreadCount = 0 } = useUnreadCount()

    return (
        <div className='z-nav border-border bg-background/80 fixed top-0 hidden min-h-20 w-full flex-wrap items-center justify-between gap-2 border-b p-3 shadow-xs backdrop-blur-md md:flex md:gap-4 md:px-6'>
            <div className='flex flex-1 items-center gap-2'>
                <Link
                    to={routePaths.playlists}
                    className={navLinkClass(location.pathname === routePaths.playlists)}
                >
                    <ListMusic className='h-4 w-4' aria-hidden />
                    <span>Playlists</span>
                </Link>
                <Link
                    to={routePaths.artists}
                    className={navLinkClass(location.pathname.startsWith(routePaths.artists))}
                >
                    <Mic2 className='h-4 w-4' aria-hidden />
                    <span>Artists</span>
                </Link>
                <Link
                    to={routePaths.history}
                    className={navLinkClass(location.pathname === routePaths.history)}
                >
                    <History className='h-4 w-4' aria-hidden />
                    <span>History</span>
                </Link>
                <Link
                    to={routePaths.stats}
                    className={navLinkClass(location.pathname === routePaths.stats)}
                >
                    <BarChart3 className='h-4 w-4' aria-hidden />
                    <span>Stats</span>
                </Link>
                <Link
                    to={routePaths.radio}
                    className={navLinkClass(location.pathname === routePaths.radio)}
                >
                    <RadioIcon className='h-4 w-4' aria-hidden />
                    <span>Radio</span>
                </Link>
                <Link
                    to={routePaths.albums}
                    className={navLinkClass(location.pathname.startsWith(routePaths.albums))}
                >
                    <Disc3 className='h-4 w-4' aria-hidden />
                    <span>My Albums</span>
                </Link>
                <Link
                    to={routePaths.nowPlaying}
                    className={navLinkClass(location.pathname === routePaths.nowPlaying)}
                >
                    <Music2 className='h-4 w-4' aria-hidden />
                    <span>Now Playing</span>
                </Link>
            </div>

            <div className='flex flex-1 justify-center'>
                <Link
                    to={routePaths.home}
                    aria-label='Home'
                    className={cn(
                        "flex h-12 w-12 cursor-pointer items-center justify-center rounded-full transition-colors duration-[150ms]",
                        location.pathname === routePaths.home
                            ? "bg-primary text-primary-foreground"
                            : "bg-surface-2 text-foreground hover:bg-surface-3",
                    )}
                >
                    <Home className='h-6 w-6' aria-hidden />
                </Link>
            </div>

            <div className='flex flex-1 items-center justify-end gap-3'>
                <Link
                    to={routePaths.queue}
                    aria-label='Download queue'
                    title='Download queue'
                    className={cn(
                        "border-border bg-surface-2 hover:bg-surface-3 flex h-11 w-16 cursor-pointer items-center justify-center gap-1 rounded-full border text-sm transition-colors duration-[150ms]",
                        location.pathname === routePaths.queue && "ring-primary ring-2",
                    )}
                >
                    <ListEnd className='h-4 w-4' aria-hidden />
                    <span className='text-primary font-bold'>{queue.length}</span>
                </Link>
                <Link
                    to={routePaths.notifications}
                    aria-label='Notifications'
                    title='Notifications'
                    className={cn(
                        "border-border bg-surface-2 hover:bg-surface-3 relative flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border transition-colors duration-[150ms]",
                        location.pathname.startsWith(routePaths.notifications) &&
                            "ring-primary ring-2",
                    )}
                >
                    <Bell className='h-5 w-5' aria-hidden />
                    {unreadCount > 0 && (
                        <span className='bg-primary text-primary-foreground absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[10px] font-bold'>
                            {unreadCount > 99 ? "99+" : unreadCount}
                        </span>
                    )}
                </Link>
                <button
                    onClick={() => toggleTheme()}
                    aria-label={mode === "dark" ? "Switch to light mode" : "Switch to dark mode"}
                    className='border-border bg-surface-2 hover:bg-surface-3 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border transition-colors duration-[150ms]'
                >
                    {mode === "dark" ? (
                        <Sun className='h-5 w-5' aria-hidden />
                    ) : (
                        <Moon className='h-5 w-5' aria-hidden />
                    )}
                </button>
                {canInstall && (
                    <button
                        onClick={() => promptInstall()}
                        aria-label='Install Melora'
                        title='Install Melora'
                        className='border-border bg-surface-2 hover:bg-surface-3 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border transition-colors duration-[150ms]'
                    >
                        <Download className='h-5 w-5' aria-hidden />
                    </button>
                )}

                <div className='relative'>
                    <button
                        onClick={() => setShowUserMenu(!showUserMenu)}
                        aria-label='User menu'
                        aria-expanded={showUserMenu}
                        className='bg-surface-3 flex h-10 w-10 cursor-pointer items-center justify-center overflow-hidden rounded-full'
                    >
                        <Avatar
                            src={user?.avatar_url}
                            name={user?.display_name || user?.username}
                            size={40}
                        />
                    </button>

                    {showUserMenu && (
                        <>
                            <button
                                type='button'
                                aria-label='Close user menu'
                                className='fixed inset-0 z-40 cursor-default'
                                onClick={() => setShowUserMenu(false)}
                            />
                            <div className='border-border bg-popover absolute top-12 right-0 z-50 w-52 overflow-hidden rounded-lg border shadow-lg'>
                                <div className='border-border border-b px-4 py-3'>
                                    <p className='text-popover-foreground text-sm font-medium'>
                                        {user?.display_name || user?.username}
                                    </p>
                                    <p className='text-muted-foreground text-xs'>{user?.email}</p>
                                </div>
                                <div className='py-1'>
                                    {user?.role === "admin" && (
                                        <Link
                                            to={routePaths.admin}
                                            onClick={() => setShowUserMenu(false)}
                                            className='text-popover-foreground hover:bg-accent flex w-full items-center gap-2 px-4 py-2 text-sm transition-colors'
                                        >
                                            <Shield className='h-4 w-4' aria-hidden />
                                            Admin dashboard
                                        </Link>
                                    )}
                                    <Link
                                        to={routePaths.profile}
                                        onClick={() => setShowUserMenu(false)}
                                        className='text-popover-foreground hover:bg-accent flex w-full items-center gap-2 px-4 py-2 text-sm transition-colors'
                                    >
                                        <User className='h-4 w-4' aria-hidden />
                                        Profile
                                    </Link>
                                    <Link
                                        to={routePaths.notificationSettings}
                                        onClick={() => setShowUserMenu(false)}
                                        className='text-popover-foreground hover:bg-accent flex w-full items-center gap-2 px-4 py-2 text-sm transition-colors'
                                    >
                                        <Settings className='h-4 w-4' aria-hidden />
                                        Notification settings
                                    </Link>
                                    {BUG_REPORTER_ENABLED && (
                                        <Link
                                            to={routePaths.reportBugs}
                                            onClick={() => setShowUserMenu(false)}
                                            className='text-popover-foreground hover:bg-accent flex w-full items-center gap-2 px-4 py-2 text-sm transition-colors'
                                        >
                                            <Bug className='h-4 w-4' aria-hidden />
                                            Reported bugs
                                        </Link>
                                    )}
                                    <button
                                        onClick={() => {
                                            setShowUserMenu(false)
                                            logout()
                                        }}
                                        className='text-destructive hover:bg-destructive/10 flex w-full cursor-pointer items-center gap-2 px-4 py-2 text-sm transition-colors'
                                    >
                                        <LogOut className='h-4 w-4' aria-hidden />
                                        Sign out
                                    </button>
                                </div>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </div>
    )
}
