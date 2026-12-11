import type { ButtonHTMLAttributes, ReactNode } from "react"

import { cn } from "@/shared/lib/cn"

const TONES = {
    neutral: "bg-black/5 text-ink-600 dark:bg-white/10 dark:text-ink-300",
    purple: "bg-purple-600 text-white",
    green: "bg-green-600 text-white",
} as const

const HOVERS = {
    red: "hover:text-primary",
    blue: "hover:text-blue-500",
    purple: "hover:text-purple-500",
    amber: "hover:text-amber-500",
    none: "",
} as const

interface AdminActionButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "title"> {
    label: string
    tone?: keyof typeof TONES
    hover?: keyof typeof HOVERS
    children: ReactNode
}

/** Compact row action; `label` doubles as tooltip and accessible name. */
export function AdminActionButton({
    label,
    tone = "neutral",
    hover = "none",
    className,
    children,
    ...props
}: AdminActionButtonProps) {
    return (
        <button
            type='button'
            title={label}
            aria-label={label}
            className={cn(
                "focus-visible:ring-ring flex h-9 cursor-pointer items-center justify-center gap-1 rounded-lg px-2.5 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none disabled:opacity-50",
                TONES[tone],
                tone === "neutral" && HOVERS[hover],
                className,
            )}
            {...props}
        >
            {children}
        </button>
    )
}
