import { cn } from "@/lib/utils"
import type { ComponentType, ReactNode, SVGProps } from "react"

export interface EmptyStateProps {
    icon: ComponentType<SVGProps<SVGSVGElement>>
    title: string
    description?: ReactNode
    action?: ReactNode
    className?: string
    /** Soft brand circle (default) vs neutral */
    tone?: "brand" | "neutral"
}

export function EmptyState({
    icon: Icon,
    title,
    description,
    action,
    className,
    tone = "brand",
}: EmptyStateProps) {
    return (
        <div
            className={cn(
                "flex flex-col items-center justify-center gap-3 px-4 py-12 text-center",
                className,
            )}
        >
            <span
                className={cn(
                    "flex h-16 w-16 items-center justify-center rounded-full",
                    tone === "brand"
                        ? "bg-primary-soft text-primary"
                        : "bg-surface-3 text-muted-foreground",
                )}
            >
                <Icon className='h-7 w-7' aria-hidden />
            </span>
            <div className='space-y-1'>
                <h2 className='text-foreground text-lg font-semibold'>{title}</h2>
                {description ? (
                    <p className='text-muted-foreground mx-auto max-w-sm text-sm'>{description}</p>
                ) : null}
            </div>
            {action ? <div className='mt-1'>{action}</div> : null}
        </div>
    )
}
