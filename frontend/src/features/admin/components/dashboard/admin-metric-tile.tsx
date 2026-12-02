import { cn } from "@/shared/lib/cn"
import type { LucideIcon } from "lucide-react"

const TONES = {
    green: "bg-green-100 text-green-500 dark:bg-green-950",
    amber: "bg-amber-100 text-amber-500 dark:bg-amber-950",
    purple: "bg-purple-100 text-purple-500 dark:bg-purple-950",
    blue: "bg-blue-100 text-blue-500 dark:bg-blue-950",
    brand: "bg-brand-100 text-primary dark:bg-brand-950",
} as const

export interface AdminMetric {
    label: string
    value: number
    icon: LucideIcon
    tone: keyof typeof TONES
}

export function AdminMetricTile({ label, value, icon: Icon, tone }: AdminMetric) {
    return (
        <div className='border-ink-200 bg-surface rounded-2xl border p-5 shadow-sm dark:border-white/10'>
            <div className='flex items-center gap-3'>
                <span
                    className={cn(
                        "flex h-10 w-10 items-center justify-center rounded-xl",
                        TONES[tone],
                    )}
                >
                    <Icon className='h-5 w-5' aria-hidden />
                </span>
                <div>
                    <p className='text-fg-muted text-xs font-medium'>{label}</p>
                    <p className='text-lg font-bold dark:text-white'>{value}</p>
                </div>
            </div>
        </div>
    )
}
