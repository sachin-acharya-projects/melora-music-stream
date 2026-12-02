import { cn } from "@/lib/utils"
import type { HTMLAttributes } from "react"

export interface SkeletonProps extends HTMLAttributes<HTMLDivElement> {
    /** preset: text line, block art, circle avatar */
    variant?: "text" | "block" | "circle"
}

export function Skeleton({ variant = "text", className, ...props }: SkeletonProps) {
    return (
        <div
            aria-hidden
            className={cn(
                "bg-surface-3 animate-pulse",
                variant === "text" && "h-4 w-full rounded",
                variant === "block" && "rounded-lg",
                variant === "circle" && "rounded-full",
                className,
            )}
            {...props}
        />
    )
}

export function SongRowSkeleton({ className }: { className?: string }) {
    return (
        <div
            className={cn(
                "border-border bg-card flex items-center gap-3 rounded-lg border p-3",
                className,
            )}
            aria-hidden
        >
            <Skeleton variant='circle' className='h-12 w-12 shrink-0' />
            <div className='min-w-0 flex-1 space-y-2'>
                <Skeleton className='h-4 w-2/3' />
                <Skeleton className='h-3 w-1/3' />
            </div>
            <Skeleton className='h-3 w-10' />
        </div>
    )
}
