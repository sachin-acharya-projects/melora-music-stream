import { cn } from "@/shared/lib/cn"
import type { LucideIcon } from "lucide-react"

interface AdminHeaderButtonProps {
    label: string
    icon: LucideIcon
    onClick: () => void
    primary?: boolean
}

export function AdminHeaderButton({
    label,
    icon: Icon,
    onClick,
    primary = false,
}: AdminHeaderButtonProps) {
    return (
        <button
            type='button'
            onClick={onClick}
            className={cn(
                "focus-visible:ring-ring flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none",
                primary
                    ? "bg-primary-hover hover:bg-primary-active text-white"
                    : "border-ink-200 hover:border-brand-300 border bg-white dark:border-white/10 dark:bg-black dark:text-white",
            )}
        >
            <Icon className='h-4 w-4' aria-hidden />
            {label}
        </button>
    )
}
