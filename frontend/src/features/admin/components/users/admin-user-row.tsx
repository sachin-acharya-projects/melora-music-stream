import { AdminBadge } from "@/features/admin/components/common/admin-badge"
import { AdminListRow } from "@/features/admin/components/common/admin-list-row"
import type { AdminUser } from "@/features/admin/types"
import { cn } from "@/shared/lib/cn"
import { BadgeCheck, ShieldOff, User as UserIcon } from "lucide-react"

interface AdminUserRowProps {
    user: AdminUser
    isSelf: boolean
    viewerIsSuperAdmin: boolean
    busy: boolean
    onToggleRole: () => void
    onToggleActive: () => void
}

const ACTION =
    "flex h-9 cursor-pointer items-center gap-1 rounded-lg px-2.5 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-50"

export function AdminUserRow({
    user,
    isSelf,
    viewerIsSuperAdmin,
    busy,
    onToggleRole,
    onToggleActive,
}: AdminUserRowProps) {
    const isAdmin = user.role === "admin"
    const canManage = !isAdmin || (viewerIsSuperAdmin && !isSelf)

    return (
        <AdminListRow
            media={
                <span className='flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-neutral-200 dark:bg-neutral-700'>
                    {user.avatar_url ? (
                        <img src={user.avatar_url} alt='' className='h-full w-full object-cover' />
                    ) : (
                        <UserIcon
                            className='h-6 w-6 text-neutral-500 dark:text-neutral-300'
                            aria-hidden
                        />
                    )}
                </span>
            }
            title={user.display_name || user.username}
            badges={
                <>
                    <AdminBadge kind={isAdmin ? "admin" : "user"} />
                    {user.is_super_admin && <AdminBadge kind='super-admin' />}
                    {isSelf && <AdminBadge kind='self' />}
                </>
            }
            subtitle={user.email}
            actions={
                canManage ? (
                    <>
                        <button
                            type='button'
                            onClick={onToggleRole}
                            disabled={busy}
                            className={ACTION}
                            title={isAdmin ? "Revoke admin" : "Grant admin"}
                        >
                            {isAdmin ? (
                                <span className='flex items-center gap-1 rounded-lg bg-purple-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-purple-700'>
                                    <ShieldOff className='h-3.5 w-3.5' aria-hidden />
                                    Revoke
                                </span>
                            ) : (
                                <span className='text-ink-600 dark:text-ink-300 flex items-center gap-1 rounded-lg bg-black/5 px-3 py-1.5 text-xs font-semibold transition-colors hover:bg-purple-100 hover:text-purple-600 dark:bg-white/10 dark:hover:bg-purple-950 dark:hover:text-purple-400'>
                                    <BadgeCheck className='h-3.5 w-3.5' aria-hidden />
                                    Make admin
                                </span>
                            )}
                        </button>
                        <button
                            type='button'
                            onClick={onToggleActive}
                            disabled={busy || isSelf}
                            className={cn(
                                "focus-visible:ring-ring h-9 cursor-pointer rounded-lg px-2.5 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-40",
                                user.is_active
                                    ? "text-ink-600 dark:text-ink-300 bg-black/5 hover:text-amber-500 dark:bg-white/10"
                                    : "bg-green-600 text-white hover:bg-green-700",
                            )}
                            title={
                                isSelf
                                    ? "You cannot deactivate your own account"
                                    : user.is_active
                                      ? "Deactivate account"
                                      : "Reactivate account"
                            }
                        >
                            {user.is_active ? "Deactivate" : "Reactivate"}
                        </button>
                    </>
                ) : undefined
            }
        />
    )
}
