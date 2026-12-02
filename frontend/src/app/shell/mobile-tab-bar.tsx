import { cn } from "@/shared/lib/cn"
import { Disc3, Home, Mic2, Music2, Radio as RadioIcon } from "lucide-react"
import { Link, useLocation } from "react-router-dom"

const TABS = [
    { to: "/", end: true, label: "Home", icon: Home },
    { to: "/artists", end: false, label: "Artists", icon: Mic2 },
    { to: "/albums", end: false, label: "Library", icon: Disc3 },
    { to: "/radio", end: false, label: "Radio", icon: RadioIcon },
    { to: "/now-playing", end: false, label: "Now Playing", icon: Music2 },
] as const

export function MobileTabBar() {
    const location = useLocation()

    if (location.pathname.startsWith("/admin")) return null

    return (
        <nav aria-label='Primary' className='fixed inset-x-0 bottom-0 z-nav border-t border-line bg-white/95 pb-safe backdrop-blur-md dark:bg-black/95 md:hidden'>
            <div className='flex items-stretch justify-around'>
                {TABS.map((tab) => {
                    const active = tab.end
                        ? location.pathname === tab.to
                        : location.pathname.startsWith(tab.to)
                    const Icon = tab.icon
                    return (
                        <Link
                            key={tab.to}
                            to={tab.to}
                            aria-current={active ? "page" : undefined}
                            className='flex flex-1 cursor-pointer flex-col items-center gap-1 py-2'
                        >
                            <span
                                className={cn(
                                    "flex h-8 w-14 items-center justify-center rounded-full transition-colors",
                                    active
                                        ? "bg-primary text-white"
                                        : "text-fg-muted",
                                )}
                            >
                                <Icon className='h-5 w-5' />
                            </span>
                            <span
                                className={cn(
                                    "text-[10px] font-medium",
                                    active
                                        ? "text-primary dark:text-brand-400"
                                        : "text-fg-muted",
                                )}
                            >
                                {tab.label}
                            </span>
                        </Link>
                    )
                })}
            </div>
        </nav>
    )
}
