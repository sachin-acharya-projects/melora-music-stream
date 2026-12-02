import { cn } from "@/lib/utils"
import type { HTMLAttributes, ReactNode } from "react"

export interface PageHeaderProps extends HTMLAttributes<HTMLDivElement> {
    /** Optional accent word rendered in brand primary */
    accent?: string
    title: string
    description?: ReactNode
    actions?: ReactNode
}

export function PageHeader({
    title,
    accent,
    description,
    actions,
    className,
    ...props
}: PageHeaderProps) {
    return (
        <div
            className={cn(
                "mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between",
                className,
            )}
            {...props}
        >
            <div className='min-w-0 space-y-1'>
                <h1 className='text-foreground text-2xl font-bold tracking-tight sm:text-3xl'>
                    {title}
                    {accent ? (
                        <>
                            {" "}
                            <span className='text-primary'>{accent}</span>
                        </>
                    ) : null}
                </h1>
                {description ? (
                    <p className='text-muted-foreground text-sm'>{description}</p>
                ) : null}
            </div>
            {actions ? (
                <div className='flex shrink-0 flex-wrap items-center gap-2'>{actions}</div>
            ) : null}
        </div>
    )
}
