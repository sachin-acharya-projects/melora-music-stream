import { UserMenu } from "@/app/shell/user-menu"
import { useUnreadCount } from "@/features/notifications"
import { useQueueStore } from "@/features/queue"
import { useThemeStore } from "@/features/theme"
import { usePwaInstall } from "@/features/pwa"
import {
    BarChart3,
    Bell,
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
    Sun,
} from "lucide-react"
import { Link, useLocation } from "react-router-dom"

export function Navbar() {
    const mode = useThemeStore((state) => state.mode)
    const toggleTheme = useThemeStore((state) => state.toggleMode)
    const queue = useQueueStore((state) => state.queue)
    const location = useLocation()
    const { canInstall, promptInstall } = usePwaInstall()
    const { data: unreadCount = 0 } = useUnreadCount()

    return (
        <div className='z-nav fixed hidden min-h-16 w-full flex-nowrap items-center justify-between gap-2 px-4 py-2 shadow-xs backdrop-blur-sm md:flex md:gap-3 md:px-5 dark:border-b dark:border-white/5'>
            <nav
                aria-label='Main navigation'
                className='flex min-w-0 flex-1 items-center gap-0.5 text-sm whitespace-nowrap'
            >
                <div className='flex items-center gap-1'>
                    <Link
                        to='/playlists'
                        className={`flex cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1.5 text-sm transition-colors ${location.pathname === "/playlists" ? "bg-primary text-white" : "hover:bg-black/5 dark:text-white dark:hover:bg-white/10"}`}
                    >
                        <ListMusic className='h-3.5 w-3.5' />
                        <span className='font-medium'>Playlists</span>
                    </Link>
                    <Link
                        to='/artists'
                        className={`flex cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1.5 text-sm transition-colors ${location.pathname.startsWith("/artists") ? "bg-primary text-white" : "hover:bg-black/5 dark:text-white dark:hover:bg-white/10"}`}
                    >
                        <Mic2 className='h-3.5 w-3.5' />
                        <span className='font-medium'>Artists</span>
                    </Link>
                    <Link
                        to='/albums'
                        className={`flex cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1.5 text-sm transition-colors ${location.pathname.startsWith("/albums") ? "bg-primary text-white" : "hover:bg-black/5 dark:text-white dark:hover:bg-white/10"}`}
                    >
                        <Disc3 className='h-3.5 w-3.5' />
                        <span className='font-medium'>Albums</span>
                    </Link>
                </div>
                <div className='flex items-center gap-1'>
                    <Link
                        to='/radio'
                        className={`flex cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1.5 text-sm transition-colors ${location.pathname === "/radio" ? "bg-primary text-white" : "hover:bg-black/5 dark:text-white dark:hover:bg-white/10"}`}
                    >
                        <RadioIcon className='h-3.5 w-3.5' />
                        <span className='font-medium'>Radio</span>
                    </Link>
                    <Link
                        to='/now-playing'
                        className={`flex cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1.5 text-sm transition-colors ${location.pathname === "/now-playing" ? "bg-primary text-white" : "hover:bg-black/5 dark:text-white dark:hover:bg-white/10"}`}
                    >
                        <Music2 className='h-3.5 w-3.5' />
                        <span className='font-medium'>Now Playing</span>
                    </Link>
                </div>
                <div className='flex items-center gap-1'>
                    <Link
                        to='/history'
                        className={`flex cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1.5 text-sm transition-colors ${location.pathname.startsWith("/history") || location.pathname.startsWith("/recently-played") ? "bg-primary text-white" : "hover:bg-black/5 dark:text-white dark:hover:bg-white/10"}`}
                    >
                        <History className='h-3.5 w-3.5' />
                        <span className='font-medium'>History</span>
                    </Link>
                    <Link
                        to='/stats'
                        className={`flex cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1.5 text-sm transition-colors ${location.pathname === "/stats" ? "bg-primary text-white" : "hover:bg-black/5 dark:text-white dark:hover:bg-white/10"}`}
                    >
                        <BarChart3 className='h-3.5 w-3.5' />
                        <span className='font-medium'>Stats</span>
                    </Link>
                </div>
            </nav>

            <div className='flex shrink-0 justify-center px-1'>
                <Link
                    to='/'
                    className={`flex h-10 w-10 cursor-pointer items-center justify-center rounded-full transition-all hover:scale-110 ${
                        location.pathname === "/"
                            ? "bg-primary text-white shadow-lg"
                            : "bg-black/5 dark:bg-white/10 dark:text-white"
                    }`}
                    title='Search & Add'
                    aria-label='Home'
                >
                    <Home className='h-5 w-5' />
                </Link>
            </div>

            <div className='flex min-w-0 flex-1 items-center justify-end gap-2'>
                <Link
                    to='/queue'
                    className={`flex h-10 w-14 cursor-pointer items-center justify-center gap-1 rounded-full bg-black/5 transition-colors hover:bg-black/10 dark:bg-white/10 dark:hover:bg-white/20 ${
                        location.pathname === "/queue" ? "ring-brand-400 ring-2" : ""
                    }`}
                    title='Queue videos'
                    aria-label={`Download queue (${queue.length})`}
                >
                    <ListEnd className='h-4 w-4 dark:text-white' />
                    <span className='text-primary -mt-3 flex h-full items-end font-bold'>
                        {queue.length}
                    </span>
                </Link>
                <Link
                    to='/notifications'
                    className={`relative flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border bg-black/5 transition-colors hover:bg-black/10 dark:border-white/10 dark:bg-white/10 dark:text-white dark:hover:bg-white/20 ${
                        location.pathname.startsWith("/notifications")
                            ? "ring-brand-400 ring-2"
                            : ""
                    }`}
                    title='Notifications'
                    aria-label={
                        unreadCount > 0 ? `Notifications (${unreadCount} unread)` : "Notifications"
                    }
                >
                    <Bell className='h-4 w-4' />
                    {unreadCount > 0 && (
                        <span className='bg-primary absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[10px] font-bold text-white'>
                            {unreadCount > 99 ? "99+" : unreadCount}
                        </span>
                    )}
                </Link>
                <button
                    onClick={() => toggleTheme()}
                    className='flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border bg-black/5 transition-colors hover:bg-black/10 dark:border-white/10 dark:bg-white/10 dark:text-white dark:hover:bg-white/20'
                    title={mode === "dark" ? "Switch to light mode" : "Switch to dark mode"}
                    aria-label={mode === "dark" ? "Switch to light mode" : "Switch to dark mode"}
                >
                    {mode === "dark" ? <Sun className='h-4 w-4' /> : <Moon className='h-4 w-4' />}
                </button>
                {canInstall && (
                    <button
                        onClick={() => promptInstall()}
                        className='flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border bg-black/5 transition-colors hover:bg-black/10 dark:border-white/10 dark:bg-white/10 dark:text-white dark:hover:bg-white/20'
                        title='Install Melora'
                        aria-label='Install Melora'
                    >
                        <Download className='h-4 w-4' />
                    </button>
                )}

                <UserMenu />
            </div>
        </div>
    )
}
