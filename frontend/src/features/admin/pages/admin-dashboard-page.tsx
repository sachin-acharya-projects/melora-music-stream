import { ListMusic, Mic2, PlayCircle, Users } from "lucide-react"

import { AdminLayout } from "@/features/admin/components/admin-layout"
import { AdminPageHeader } from "@/features/admin/components/common/admin-page-header"
import { AdminMetricTile } from "@/features/admin/components/dashboard/admin-metric-tile"
import { useAdminDashboard } from "@/features/admin/hooks/use-admin"
import { dashboardMetrics, publishedPercent } from "@/features/admin/lib/dashboard-metrics"
import { useTitle } from "@/shared/hooks/use-title"
import { QueryState } from "@/shared/ui/query-state"
import { StatsCard } from "@/shared/ui/stats-card"

export default function AdminDashboardPage() {
    useTitle("Admin")
    const dashboard = useAdminDashboard()
    const data = dashboard.data

    return (
        <AdminLayout>
            <AdminPageHeader
                title='Dashboard'
                accent='Overview'
                description='Catalog and activity metrics across Melora'
            />
            <QueryState query={dashboard}>
                {data && (
                    <>
                        <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4'>
                            <StatsCard
                                icon={Mic2}
                                label='Artists'
                                value={String(data.artists_total)}
                                hint={`${data.artists_featured} featured · ${publishedPercent(data.artists_published, data.artists_total)}% published`}
                            />
                            <StatsCard
                                icon={ListMusic}
                                label='Songs'
                                value={String(data.songs_total)}
                                hint={`${data.songs_featured} featured · ${publishedPercent(data.songs_published, data.songs_total)}% published`}
                            />
                            <StatsCard
                                icon={Users}
                                label='Users'
                                value={String(data.users_total)}
                                hint={`${data.active_users} active`}
                            />
                            <StatsCard
                                icon={PlayCircle}
                                label='Total plays'
                                value={String(data.total_plays)}
                                hint={`${data.plays_last_30_days} in the last 30 days`}
                            />
                        </div>
                        <div className='mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4'>
                            {dashboardMetrics(data).map((metric) => (
                                <AdminMetricTile key={metric.label} {...metric} />
                            ))}
                        </div>
                    </>
                )}
            </QueryState>
        </AdminLayout>
    )
}
