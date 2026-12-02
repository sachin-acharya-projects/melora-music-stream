import { cn } from "@/lib/utils"
import type { HTMLAttributes, ReactNode } from "react"

type BadgeVariant = "brand" | "neutral" | "success" | "warning" | "info" | "danger"

const variantClass: Record<BadgeVariant, string> = {
    brand: "bg-primary-soft text-primary",
    neutral: "bg-surface-3 text-muted-foreground",
    success: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
    warning: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
    info: "bg-sky-500/15 text-sky-700 dark:text-sky-400",
    danger: "bg-destructive/15 text-destructive",
}

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
    variant?: BadgeVariant
    children: ReactNode
}

export function Badge({ className, variant = "neutral", ...props }: BadgeProps) {
    return (
        <span
            className={cn(
                "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium",
                variantClass[variant],
                className,
            )}
            {...props}
        />
    )
}
