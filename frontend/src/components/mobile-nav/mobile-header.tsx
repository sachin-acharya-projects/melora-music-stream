import Avatar from "@/components/ui/avatar/avatar"
import { useAuth } from "@/hooks/useAuth"
import { useUnreadCount } from "@/hooks/useNotifications"
import { useThemeStore } from "@/hooks/useTheme"
import { usePwaInstall } from "@/hooks/usePwaInstall"
import { cn } from "@/lib/utils"
import { routePaths } from "@/routes"
import { Bell, Download, Moon, Music2, Sun } from "lucide-react"
import { Link } from "react-router-dom"

export default function MobileHeader() {
    const mode = useThemeStore((state) => state.mode)
    const toggleTheme = useThemeStore((state) => state.toggleMode)
    const { user } = useAuth()
    const { data: unreadCount = 0 } = useUnreadCount()
    const { canInstall, promptInstall } = usePwaInstall()

    return (
        <header className='pt-safe z-nav border-border bg-background/90 fixed inset-x-0 top-0 flex h-16 items-center justify-between border-b px-4 backdrop-blur-md md:hidden'>
            <Link to={routePaths.home} className='flex items-center gap-2' aria-label='Melora home'>
                <span className='bg-primary text-primary-foreground flex h-9 w-9 items-center justify-center rounded-full'>
                    <Music2 className='h-5 w-5' aria-hidden />
                </span>
                <span className='text-foreground text-lg font-bold'>Melora</span>
            </Link>

            <div className='flex items-center gap-2'>
                <Link
                    to={routePaths.notifications}
                    aria-label='Notifications'
                    className={cn(
                        "bg-surface-2 text-foreground hover:bg-surface-3 relative flex h-10 w-10 items-center justify-center rounded-full transition-colors duration-[150ms]",
                        unreadCount > 0 && "ring-primary ring-2",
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
                    className='bg-surface-2 text-foreground hover:bg-surface-3 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full transition-colors duration-[150ms]'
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
                        className='bg-surface-2 text-foreground hover:bg-surface-3 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full transition-colors duration-[150ms]'
                    >
                        <Download className='h-5 w-5' aria-hidden />
                    </button>
                )}
                <Link
                    to={routePaths.profile}
                    aria-label='Profile'
                    className='bg-surface-3 flex h-9 w-9 items-center justify-center overflow-hidden rounded-full'
                >
                    <Avatar
                        src={user?.avatar_url}
                        name={user?.display_name || user?.username}
                        size={36}
                    />
                </Link>
            </div>
        </header>
    )
}
