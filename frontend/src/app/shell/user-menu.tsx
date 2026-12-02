import { useAuth } from "@/features/auth"
import { BUG_REPORTER_ENABLED } from "@/shared/config"
import { Avatar } from "@/shared/ui/avatar"
import { DropdownMenu } from "@/shared/ui/dropdown-menu"
import { DropdownMenuItem } from "@/shared/ui/dropdown-menu-item"
import { Bug, LogOut, Settings, Shield, User, type LucideIcon } from "lucide-react"
import { useNavigate } from "react-router-dom"

const ITEM =
    "rounded-none px-4 py-2 font-normal text-neutral-700 data-[highlighted]:bg-neutral-100 dark:text-neutral-300 dark:data-[highlighted]:bg-neutral-800 gap-2"

interface MenuLink {
    to: string
    label: string
    icon: LucideIcon
    show: boolean
}

export function UserMenu() {
    const { user, logout } = useAuth()
    const navigate = useNavigate()

    const links: MenuLink[] = [
        { to: "/admin", label: "Admin dashboard", icon: Shield, show: user?.role === "admin" },
        { to: "/profile", label: "Profile", icon: User, show: true },
        {
            to: "/notifications/settings",
            label: "Notification settings",
            icon: Settings,
            show: true,
        },
        { to: "/report-bugs", label: "Reported bugs", icon: Bug, show: BUG_REPORTER_ENABLED },
    ]

    return (
        <DropdownMenu
            align='end'
            className='w-48 rounded-lg border-neutral-200 p-0 shadow-lg dark:border-neutral-700 dark:bg-neutral-900'
            trigger={
                <button
                    type='button'
                    aria-label='User menu'
                    title='User menu'
                    className='focus-visible:ring-ring flex h-9 w-9 cursor-pointer items-center justify-center overflow-hidden rounded-full bg-neutral-200 focus-visible:ring-2 focus-visible:outline-none dark:bg-neutral-700'
                >
                    <Avatar
                        src={user?.avatar_url}
                        name={user?.display_name || user?.username}
                        size={36}
                    />
                </button>
            }
        >
            <div className='border-b border-neutral-200 px-4 py-3 dark:border-neutral-700'>
                <p className='text-sm font-medium text-neutral-900 dark:text-white'>
                    {user?.display_name || user?.username}
                </p>
                <p className='text-xs text-neutral-500 dark:text-neutral-400'>{user?.email}</p>
            </div>
            <div className='py-1'>
                {links
                    .filter((link) => link.show)
                    .map(({ to, label, icon: Icon }) => (
                        <DropdownMenuItem key={to} className={ITEM} onSelect={() => navigate(to)}>
                            <Icon className='h-4 w-4' />
                            {label}
                        </DropdownMenuItem>
                    ))}
                <DropdownMenuItem
                    destructive
                    className='text-primary-hover data-[highlighted]:bg-primary-soft dark:text-brand-400 dark:data-[highlighted]:bg-brand-900/20 gap-2 rounded-none px-4 py-2 font-normal'
                    onSelect={() => void logout()}
                >
                    <LogOut className='h-4 w-4' />
                    Sign out
                </DropdownMenuItem>
            </div>
        </DropdownMenu>
    )
}
