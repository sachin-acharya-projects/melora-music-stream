import { type LucideIcon } from "lucide-react"

interface StatsCardProps {
    icon: LucideIcon
    label: string
    value: string
    hint?: string
}

export function StatsCard({ icon: Icon, label, value, hint }: StatsCardProps) {
    return (
        <div className='border-line bg-surface flex items-center gap-4 rounded-2xl border p-5 shadow-sm'>
            <span className='bg-brand-100 dark:bg-brand-950 flex h-12 w-12 shrink-0 items-center justify-center rounded-xl'>
                <Icon className='text-primary h-6 w-6' />
            </span>
            <div className='min-w-0'>
                <p className='text-fg-muted text-xs font-medium'>{label}</p>
                <p className='truncate text-xl font-bold dark:text-white'>{value}</p>
                {hint && <p className='text-ink-400 text-xs'>{hint}</p>}
            </div>
        </div>
    )
}
