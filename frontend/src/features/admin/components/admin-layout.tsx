import { useAuth } from "@/features/auth/hooks/use-auth"
import { useTitle } from "@/shared/hooks/use-title"
import { BUG_REPORTER_ENABLED } from "@/shared/config"
import {
    BarChart3,
    Bug,
    LayoutDashboard,
    ListMusic,
    Mic2,
    Shield,
    Users,
} from "lucide-react"
import { Link, useLocation } from "react-router-dom"

const NAV_ITEMS = [
    { to: "/admin", end: true, label: "Dashboard", icon: LayoutDashboard },
    { to: "/admin/artists", end: false, label: "Artists", icon: Mic2 },
    { to: "/admin/songs", end: false, label: "Songs", icon: ListMusic },
    { to: "/admin/users", end: false, label: "Users", icon: Users },
    { to: "/admin/bugs", end: false, label: "Bug Reports", icon: Bug },
].filter((item) => item.to !== "/admin/bugs" || BUG_REPORTER_ENABLED)

export function AdminLayout({ children }: { children: React.ReactNode }) {
    const location = useLocation()
    const { user } = useAuth()

    useTitle(`Admin${location.pathname === "/admin" ? "" : ` · ${location.pathname.split("/")[2]}`}`)

    return (
        <div className='mx-auto flex w-full max-w-none items-start gap-8 px-4 pt-10 pb-40 md:px-6 lg:px-8'>
            <aside className='sticky top-20 hidden h-[calc(100dvh-6rem)] w-56 shrink-0 flex-col gap-1 md:flex'>
                <div className='mb-4 flex items-center gap-2 px-2'>
                    <Shield className='h-5 w-5 text-red-500' />
                    <h2 className='text-lg font-bold dark:text-white'>Admin</h2>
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
                            className={`flex cursor-pointer items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors ${
                                active
                                    ? "bg-red-600 text-white"
                                    : "text-gray-600 hover:bg-black/5 dark:text-gray-300 dark:hover:bg-white/10"
                            }`}
                        >
                            <Icon className='h-4 w-4' />
                            {item.label}
                        </Link>
                    )
                })}
                <div className='mt-auto px-2 pt-8 text-xs text-gray-400 dark:text-gray-500'>
                    Signed in as
                    <br />
                    <span className='font-medium text-gray-600 dark:text-gray-300'>
                        {user?.display_name || user?.username}
                    </span>
                </div>
            </aside>

            <main className='min-w-0 flex-1'>
                <div className='mb-6 flex items-center gap-2 md:hidden'>
                    <Shield className='h-5 w-5 text-red-500' />
                    <h2 className='text-lg font-bold dark:text-white'>Admin</h2>
                </div>
                {children}
            </main>

            <Link
                to='/'
                className='fixed right-6 bottom-6 z-100 hidden h-13 w-13 cursor-pointer items-center justify-center rounded-full bg-white/80 shadow-lg backdrop-blur transition-transform hover:scale-105 dark:bg-white/10 dark:text-white md:flex'
                title='Back to Melora'
            >
                <BarChart3 className='h-5 w-5' />
            </Link>

            <nav className='fixed inset-x-0 bottom-0 z-100 border-t border-gray-200 bg-white/95 pb-safe backdrop-blur-md dark:border-white/10 dark:bg-black/95 md:hidden'>
                <div className='flex items-stretch justify-around'>
                    {NAV_ITEMS.map((item) => {
                        const active = item.end
                            ? location.pathname === item.to
                            : location.pathname.startsWith(item.to)
                        const Icon = item.icon
                        return (
                            <Link
                                key={item.to}
                                to={item.to}
                                className='flex flex-1 cursor-pointer flex-col items-center gap-1 py-2'
                            >
                                <span
                                    className={`flex h-8 w-14 items-center justify-center rounded-full transition-colors ${
                                        active
                                            ? "bg-red-600 text-white"
                                            : "text-gray-500 dark:text-gray-400"
                                    }`}
                                >
                                    <Icon className='h-4 w-4' />
                                </span>
                                <span
                                    className={`text-[10px] font-medium ${
                                        active
                                            ? "text-red-500 dark:text-red-400"
                                            : "text-gray-500 dark:text-gray-400"
                                    }`}
                                >
                                    {item.label}
                                </span>
                            </Link>
                        )
                    })}
                </div>
            </nav>
        </div>
    )
}
