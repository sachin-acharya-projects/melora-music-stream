import { cn } from "@/shared/lib/cn"
import { forwardRef, type ButtonHTMLAttributes } from "react"

export const FOCUS_RING =
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"

const VARIANTS = {
    primary: "bg-primary-hover text-white shadow-lg hover:bg-primary-active active:scale-95",
    secondary:
        "border bg-surface text-fg shadow-sm hover:bg-ink-50 active:scale-95 dark:border-white/10 dark:hover:bg-white/5",
    ghost: "text-ink-600 hover:bg-ink-100 dark:text-ink-400 dark:hover:bg-white/5",
    destructive: "bg-primary-hover text-white shadow-lg hover:bg-primary-active active:scale-95",
} as const

const SIZES = {
    sm: "h-8 px-3 text-xs",
    md: "h-10 px-4 text-sm",
    lg: "h-12 px-6 text-sm",
} as const

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: keyof typeof VARIANTS
    size?: keyof typeof SIZES
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
    { variant = "primary", size = "md", className, type = "button", ...props },
    ref,
) {
    return (
        <button
            ref={ref}
            type={type}
            className={cn(
                "inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl font-bold transition-all disabled:cursor-not-allowed disabled:opacity-50",
                FOCUS_RING,
                VARIANTS[variant],
                SIZES[size],
                className,
            )}
            {...props}
        />
    )
})
