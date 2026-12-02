import { cn } from "@/shared/lib/cn"

export function Skeleton({ className }: { className?: string }) {
    return <div aria-hidden className={cn("animate-pulse rounded-xl bg-ink-100 dark:bg-white/5", className)} />
}
