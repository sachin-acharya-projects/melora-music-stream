import { cn } from "@/shared/lib/cn"

export function SelectedBadge({ className }: { className?: string }) {
    return (
        <div
            aria-hidden
            className={cn(
                "flex items-center justify-center rounded bg-primary-hover text-[10px] text-white",
                className,
            )}
        >
            ✓
        </div>
    )
}
