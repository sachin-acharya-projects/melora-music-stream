import { type LucideIcon } from "lucide-react"

interface StatsCardProps {
    icon: LucideIcon
    label: string
    value: string
    hint?: string
}

export function StatsCard({ icon: Icon, label, value, hint }: StatsCardProps) {
    return (
        <div className='flex items-center gap-4 rounded-2xl border border-line bg-surface p-5 shadow-sm'>
            <span className='flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand-100 dark:bg-brand-950'>
                <Icon className='h-6 w-6 text-primary' />
            </span>
            <div className='min-w-0'>
                <p className='text-xs font-medium text-fg-muted'>{label}</p>
                <p className='truncate text-xl font-bold dark:text-white'>{value}</p>
                {hint && <p className='text-xs text-ink-400'>{hint}</p>}
            </div>
        </div>
    )
}
