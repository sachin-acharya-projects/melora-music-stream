import type { LucideIcon } from "lucide-react"

import { cn } from "@/shared/lib/cn"

interface ChannelToggleProps {
    label: string
    icon: LucideIcon
    enabled: boolean
    onToggle: () => void
}

export function ChannelToggle({ label, icon: Icon, enabled, onToggle }: ChannelToggleProps) {
    return (
        <button
            type='button'
            aria-pressed={enabled}
            onClick={onToggle}
            className={cn(
                "focus-visible:ring-ring flex cursor-pointer items-center gap-2 rounded-xl border px-4 py-2 text-sm font-medium transition-all focus-visible:ring-2 focus-visible:outline-none",
                enabled
                    ? "border-brand-300 bg-primary-soft text-primary-hover dark:border-brand-800 dark:bg-brand-950/40 dark:text-brand-400"
                    : "border-ink-200 text-fg-muted hover:bg-black/5 dark:border-white/10 dark:hover:bg-white/10",
            )}
        >
            <Icon className='size-4' aria-hidden />
            {label}
        </button>
    )
}
