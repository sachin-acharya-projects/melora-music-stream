import { Activity, Clock, TrendingUp } from "lucide-react"

import type { StatsData } from "@/features/stats/types"
import { formatPlayTime, formatTotalPlayTime } from "@/shared/lib/format"
import { StatsCard } from "@/shared/ui/stats-card"

export function StatsSummary({ stats }: { stats: StatsData }) {
    const last30 = stats.plays_last_30_days ?? []
    return (
        <div className='mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3'>
            <StatsCard
                icon={Activity}
                label='Total Plays'
                value={stats.total_plays.toLocaleString()}
            />
            <StatsCard
                icon={Clock}
                label='Play Time'
                value={formatTotalPlayTime(stats.total_play_time)}
                hint={`~${formatPlayTime(stats.total_play_time)} all time`}
            />
            <StatsCard
                icon={TrendingUp}
                label='Last 30 Days'
                value={last30.reduce((acc, d) => acc + d.plays, 0).toLocaleString()}
                hint={`${last30.length} active days`}
            />
        </div>
    )
}
