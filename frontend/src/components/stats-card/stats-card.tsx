import { type LucideIcon } from "lucide-react"

interface StatsCardProps {
    icon: LucideIcon
    label: string
    value: string
    hint?: string
}

export function StatsCard({ icon: Icon, label, value, hint }: StatsCardProps) {
    return (
        <div className='border-border bg-card flex items-center gap-4 rounded-xl border p-5 shadow-sm'>
            <span className='bg-primary-soft text-primary flex h-12 w-12 shrink-0 items-center justify-center rounded-xl'>
                <Icon className='h-6 w-6' aria-hidden />
            </span>
            <div className='min-w-0'>
                <p className='text-muted-foreground text-xs font-medium'>{label}</p>
                <p className='text-foreground truncate text-xl font-bold'>{value}</p>
                {hint && <p className='text-muted-foreground text-xs'>{hint}</p>}
            </div>
        </div>
    )
}
