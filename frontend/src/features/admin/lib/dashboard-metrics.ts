import { CheckCircle2, EyeOff, Shield, Star, TrendingUp } from "lucide-react"

import type { AdminMetric } from "@/features/admin/components/dashboard/admin-metric-tile"
import type { AdminDashboard } from "@/features/admin/types"

export const publishedPercent = (published: number, total: number): number =>
    total ? Math.round((published / total) * 100) : 0

export function dashboardMetrics(data: AdminDashboard): AdminMetric[] {
    return [
        {
            label: "Artists published",
            value: data.artists_published,
            icon: CheckCircle2,
            tone: "green",
        },
        { label: "Artists hidden", value: data.artists_hidden, icon: EyeOff, tone: "amber" },
        {
            label: "Songs published",
            value: data.songs_published,
            icon: CheckCircle2,
            tone: "green",
        },
        { label: "Songs hidden", value: data.songs_hidden, icon: EyeOff, tone: "amber" },
        { label: "Featured artists", value: data.artists_featured, icon: Star, tone: "purple" },
        { label: "Featured songs", value: data.songs_featured, icon: Star, tone: "purple" },
        {
            label: "Plays in 30 days",
            value: data.plays_last_30_days,
            icon: TrendingUp,
            tone: "blue",
        },
        { label: "Active users", value: data.active_users, icon: Shield, tone: "brand" },
    ]
}
