import { cn } from "@/lib/utils"
import type { ReactNode } from "react"

export interface SectionHeaderProps {
    title: ReactNode
    description?: ReactNode
    actions?: ReactNode
    className?: string
    /** Heading level for a11y */
    as?: "h2" | "h3"
}

export function SectionHeader({
    title,
    description,
    actions,
    className,
    as: Heading = "h2",
}: SectionHeaderProps) {
    return (
        <div className={cn("mb-3 flex items-center justify-between gap-3", className)}>
            <div className='min-w-0 space-y-0.5'>
                <Heading className='text-foreground text-lg font-bold tracking-tight'>
                    {title}
                </Heading>
                {description ? (
                    <p className='text-muted-foreground text-sm'>{description}</p>
                ) : null}
            </div>
            {actions ? <div className='flex shrink-0 items-center gap-2'>{actions}</div> : null}
        </div>
    )
}
