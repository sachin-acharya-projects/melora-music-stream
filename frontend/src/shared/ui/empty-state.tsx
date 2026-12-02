import { cn } from "@/shared/lib/cn"
import type { LucideIcon } from "lucide-react"
import type { ReactNode } from "react"

interface EmptyStateProps {
    icon?: LucideIcon
    title: ReactNode
    description?: ReactNode
    action?: ReactNode
    className?: string
}

export function EmptyState({ icon: Icon, title, description, action, className }: EmptyStateProps) {
    return (
        <div
            className={cn("flex flex-col items-center justify-center py-20 text-center", className)}
        >
            {Icon ? (
                <div className='bg-primary-soft text-primary dark:bg-primary/10 mb-4 flex h-16 w-16 items-center justify-center rounded-full'>
                    <Icon className='h-8 w-8' aria-hidden />
                </div>
            ) : null}
            <h3 className='text-lg font-bold dark:text-white'>{title}</h3>
            {description ? (
                <p className='text-fg-muted mt-1 max-w-sm text-sm'>{description}</p>
            ) : null}
            {action ? <div className='mt-6'>{action}</div> : null}
        </div>
    )
}
