import { cn } from "@/shared/lib/cn"

export function SelectedBadge({ className }: { className?: string }) {
    return (
        <div
            aria-hidden
            className={cn(
                "bg-primary-hover flex items-center justify-center rounded-sm text-[10px] text-white",
                className,
            )}
        >
            ✓
        </div>
    )
}
