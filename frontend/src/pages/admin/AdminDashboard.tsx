import AdminLayout from "@/components/admin/admin-layout"
import { StatsCard } from "@/components/stats-card/stats-card"
import { useAdminDashboard } from "@/hooks/useAdmin"
import {
    EyeOff,
    ListMusic,
    Mic2,
    PlayCircle,
    Shield,
    Star,
    TrendingUp,
    Users,
    CheckCircle2,
} from "lucide-react"
import { Loader2 } from "lucide-react"

export default function AdminDashboard() {
    const { data, isLoading } = useAdminDashboard()

    if (isLoading || !data) {
        return (
            <AdminLayout>
                <div className='flex justify-center pt-20'>
                    <Loader2 className='text-primary h-12 w-12 animate-spin' />
                </div>
            </AdminLayout>
        )
    }

    const artistPublishedPct = data.artists_total
        ? Math.round((data.artists_published / data.artists_total) * 100)
        : 0
    const songPublishedPct = data.songs_total
        ? Math.round((data.songs_published / data.songs_total) * 100)
        : 0

    return (
        <AdminLayout>
            <div className='mb-8'>
                <h1 className='text-foreground text-3xl font-bold'>
                    Dashboard <span className='text-primary'>Overview</span>
                </h1>
                <p className='text-muted-foreground mt-1 text-sm'>
                    Catalog and activity metrics across Melora
                </p>
            </div>

            <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4'>
                <StatsCard
                    icon={Mic2}
                    label='Artists'
                    value={String(data.artists_total)}
                    hint={`${data.artists_featured} featured · ${artistPublishedPct}% published`}
                />
                <StatsCard
                    icon={ListMusic}
                    label='Songs'
                    value={String(data.songs_total)}
                    hint={`${data.songs_featured} featured · ${songPublishedPct}% published`}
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
                <div className='bg-card border-border rounded-2xl border p-5 shadow-xs'>
                    <div className='flex items-center gap-3'>
                        <span className='flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 dark:bg-emerald-950'>
                            <CheckCircle2 className='h-5 w-5 text-emerald-500' />
                        </span>
                        <div>
                            <p className='text-muted-foreground text-xs font-medium'>
                                Artists published
                            </p>
                            <p className='text-foreground text-lg font-bold'>
                                {data.artists_published}
                            </p>
                        </div>
                    </div>
                </div>
                <div className='bg-card border-border rounded-2xl border p-5 shadow-xs'>
                    <div className='flex items-center gap-3'>
                        <span className='flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 dark:bg-amber-950'>
                            <EyeOff className='h-5 w-5 text-amber-500' />
                        </span>
                        <div>
                            <p className='text-muted-foreground text-xs font-medium'>
                                Artists hidden
                            </p>
                            <p className='text-foreground text-lg font-bold'>
                                {data.artists_hidden}
                            </p>
                        </div>
                    </div>
                </div>
                <div className='bg-card border-border rounded-2xl border p-5 shadow-xs'>
                    <div className='flex items-center gap-3'>
                        <span className='flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 dark:bg-emerald-950'>
                            <CheckCircle2 className='h-5 w-5 text-emerald-500' />
                        </span>
                        <div>
                            <p className='text-muted-foreground text-xs font-medium'>
                                Songs published
                            </p>
                            <p className='text-foreground text-lg font-bold'>
                                {data.songs_published}
                            </p>
                        </div>
                    </div>
                </div>
                <div className='bg-card border-border rounded-2xl border p-5 shadow-xs'>
                    <div className='flex items-center gap-3'>
                        <span className='flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 dark:bg-amber-950'>
                            <EyeOff className='h-5 w-5 text-amber-500' />
                        </span>
                        <div>
                            <p className='text-muted-foreground text-xs font-medium'>
                                Songs hidden
                            </p>
                            <p className='text-foreground text-lg font-bold'>{data.songs_hidden}</p>
                        </div>
                    </div>
                </div>
                <div className='bg-card border-border rounded-2xl border p-5 shadow-xs'>
                    <div className='flex items-center gap-3'>
                        <span className='bg-primary-soft flex h-10 w-10 items-center justify-center rounded-xl'>
                            <Star className='text-primary h-5 w-5' />
                        </span>
                        <div>
                            <p className='text-muted-foreground text-xs font-medium'>
                                Featured artists
                            </p>
                            <p className='text-foreground text-lg font-bold'>
                                {data.artists_featured}
                            </p>
                        </div>
                    </div>
                </div>
                <div className='bg-card border-border rounded-2xl border p-5 shadow-xs'>
                    <div className='flex items-center gap-3'>
                        <span className='bg-primary-soft flex h-10 w-10 items-center justify-center rounded-xl'>
                            <Star className='text-primary h-5 w-5' />
                        </span>
                        <div>
                            <p className='text-muted-foreground text-xs font-medium'>
                                Featured songs
                            </p>
                            <p className='text-foreground text-lg font-bold'>
                                {data.songs_featured}
                            </p>
                        </div>
                    </div>
                </div>
                <div className='bg-card border-border rounded-2xl border p-5 shadow-xs'>
                    <div className='flex items-center gap-3'>
                        <span className='bg-primary-soft flex h-10 w-10 items-center justify-center rounded-xl'>
                            <TrendingUp className='text-primary h-5 w-5' />
                        </span>
                        <div>
                            <p className='text-muted-foreground text-xs font-medium'>
                                Plays in 30 days
                            </p>
                            <p className='text-foreground text-lg font-bold'>
                                {data.plays_last_30_days}
                            </p>
                        </div>
                    </div>
                </div>
                <div className='bg-card border-border rounded-2xl border p-5 shadow-xs'>
                    <div className='flex items-center gap-3'>
                        <span className='bg-primary-soft flex h-10 w-10 items-center justify-center rounded-xl'>
                            <Shield className='text-primary h-5 w-5' />
                        </span>
                        <div>
                            <p className='text-muted-foreground text-xs font-medium'>
                                Active users
                            </p>
                            <p className='text-foreground text-lg font-bold'>{data.active_users}</p>
                        </div>
                    </div>
                </div>
            </div>
        </AdminLayout>
    )
}
