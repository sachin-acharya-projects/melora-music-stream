import { User as UserIcon } from "lucide-react"

import { AdminLayout } from "@/features/admin/components/admin-layout"
import { AdminListPanel } from "@/features/admin/components/common/admin-list-panel"
import { AdminPageHeader } from "@/features/admin/components/common/admin-page-header"
import { AdminSearchInput } from "@/features/admin/components/common/admin-search-input"
import { AdminUserRow } from "@/features/admin/components/users/admin-user-row"
import { useAdminUserActions, useAdminUsers } from "@/features/admin/hooks/use-admin"
import { ADMIN_PAGE_SIZE, useAdminListState } from "@/features/admin/hooks/use-admin-list-state"
import { useAuth } from "@/features/auth"
import { useTitle } from "@/shared/hooks/use-title"

export default function AdminUsersPage() {
    useTitle("Admin · Users")
    const { user: me } = useAuth()
    const list = useAdminListState()
    const users = useAdminUsers({
        search: list.debouncedQuery || undefined,
        page: list.page,
        page_size: ADMIN_PAGE_SIZE,
    })
    const { updateUser } = useAdminUserActions()
    const items = users.data?.items ?? []

    return (
        <AdminLayout>
            <AdminPageHeader
                title='Users'
                accent='Manager'
                description='Manage accounts, roles and active state'
            />
            <div className='mb-4'>
                <AdminSearchInput
                    value={list.query}
                    onChange={list.setQuery}
                    placeholder='Search name, email or username...'
                    className='w-64'
                />
            </div>

            <AdminListPanel
                query={users}
                total={users.data?.total ?? 0}
                noun='user'
                isEmpty={items.length === 0}
                emptyIcon={UserIcon}
                emptyText={
                    list.debouncedQuery
                        ? `Nothing matched "${list.debouncedQuery}"`
                        : "No users yet"
                }
                page={list.page}
                totalPages={list.totalPages(users.data?.total)}
                onPageChange={list.setPage}
            >
                {items.map((user) => (
                    <AdminUserRow
                        key={user.id}
                        user={user}
                        isSelf={user.id === me?.id}
                        viewerIsSuperAdmin={me?.is_super_admin === true}
                        busy={updateUser.isPending}
                        onToggleRole={() =>
                            updateUser.mutate({
                                id: user.id,
                                update: { role: user.role === "admin" ? "user" : "admin" },
                            })
                        }
                        onToggleActive={() =>
                            updateUser.mutate({
                                id: user.id,
                                update: { is_active: !user.is_active },
                            })
                        }
                    />
                ))}
            </AdminListPanel>
        </AdminLayout>
    )
}
