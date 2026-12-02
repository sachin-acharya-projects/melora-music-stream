import { cn } from "@/shared/lib/cn"
import { Loader2 } from "lucide-react"
import type { ReactNode } from "react"

interface SeedChipProps {
    onClick: () => void
    loading?: boolean
    selected?: boolean
    children: ReactNode
}

export function SeedChip({ onClick, loading = false, selected, children }: SeedChipProps) {
    return (
        <button
            type='button'
            disabled={loading}
            aria-pressed={selected}
            onClick={onClick}
            className={cn(
                "flex cursor-pointer items-center gap-1 rounded-full border px-3 py-1.5 text-sm font-medium transition-all disabled:cursor-wait disabled:opacity-60",
                selected
                    ? "border-primary bg-primary-hover text-white"
                    : "bg-surface hover:border-brand-300 hover:text-primary dark:border-white/10 dark:text-white",
            )}
        >
            {loading && <Loader2 className='h-3.5 w-3.5 animate-spin' />}
            {selected && <span aria-hidden>✓</span>}
            {children}
        </button>
    )
}
