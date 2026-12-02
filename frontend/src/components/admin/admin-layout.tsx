import BottomNav from "@/components/mobile-nav/bottom-nav"
import { BUG_REPORTER_ENABLED } from "@/config"
import { useAuth } from "@/hooks/useAuth"
import { useTitle } from "@/hooks/useTitle"
import { cn } from "@/lib/utils"
import { routePaths } from "@/routes"
import { Bug, LayoutDashboard, ListMusic, Mic2, Shield, Users } from "lucide-react"
import { Link, useLocation } from "react-router-dom"

const NAV_ITEMS = [
    { to: routePaths.admin, end: true, label: "Dashboard", icon: LayoutDashboard },
    { to: routePaths.adminArtists, end: false, label: "Artists", icon: Mic2 },
    { to: routePaths.adminSongs, end: false, label: "Songs", icon: ListMusic },
    { to: routePaths.adminUsers, end: false, label: "Users", icon: Users },
    { to: routePaths.adminBugs, end: false, label: "Bugs", icon: Bug },
].filter((item) => item.to !== routePaths.adminBugs || BUG_REPORTER_ENABLED)

export default function AdminLayout({ children }: { children: React.ReactNode }) {
    const location = useLocation()
    const { user } = useAuth()

    useTitle(
        `Admin${location.pathname === routePaths.admin ? "" : ` · ${location.pathname.split("/")[2]}`}`,
    )

    return (
        <div className='max-w-wide mx-auto flex w-full gap-8 px-4 pt-10 pb-40'>
            <aside className='hidden w-56 shrink-0 flex-col gap-1 md:flex'>
                <div className='mb-4 flex items-center gap-2 px-2'>
                    <Shield className='text-primary h-5 w-5' aria-hidden />
                    <h2 className='text-foreground text-lg font-bold'>Admin</h2>
                </div>
                {NAV_ITEMS.map((item) => {
                    const active = item.end
                        ? location.pathname === item.to
                        : location.pathname.startsWith(item.to)
                    const Icon = item.icon
                    return (
                        <Link
                            key={item.to}
                            to={item.to}
                            aria-current={active ? "page" : undefined}
                            className={cn(
                                "flex cursor-pointer items-center gap-3 rounded-md px-4 py-2.5 text-sm font-medium transition-colors duration-[150ms]",
                                active
                                    ? "bg-primary text-primary-foreground"
                                    : "text-muted-foreground hover:bg-surface-2 hover:text-foreground",
                            )}
                        >
                            <Icon className='h-4 w-4' aria-hidden />
                            {item.label}
                        </Link>
                    )
                })}
                <div className='text-muted-foreground mt-auto px-2 pt-8 text-xs'>
                    Signed in as
                    <br />
                    <span className='text-foreground font-medium'>
                        {user?.display_name || user?.username}
                    </span>
                </div>
            </aside>

            <main className='min-w-0 flex-1'>
                <div className='mb-6 flex items-center gap-2 md:hidden'>
                    <Shield className='text-primary h-5 w-5' aria-hidden />
                    <h2 className='text-foreground text-lg font-bold'>Admin</h2>
                </div>
                {children}
            </main>

            <BottomNav tabs={NAV_ITEMS} />
        </div>
    )
}
