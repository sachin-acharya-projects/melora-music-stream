import { cn } from "@/shared/lib/cn"

export function Skeleton({ className }: { className?: string }) {
    return (
        <div
            aria-hidden
            className={cn("bg-ink-100 animate-pulse rounded-xl dark:bg-white/5", className)}
        />
    )
}
