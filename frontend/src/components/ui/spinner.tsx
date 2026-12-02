import { cn } from "@/lib/utils"
import { Loader2 } from "lucide-react"
import type { HTMLAttributes } from "react"

export interface SpinnerProps extends HTMLAttributes<HTMLSpanElement> {
    size?: "sm" | "md" | "lg"
    /** Accessible label; defaults to decorative when omitted and aria-hidden is set */
    label?: string
}

const sizeClass = {
    sm: "h-4 w-4",
    md: "h-8 w-8",
    lg: "h-12 w-12",
} as const

export function Spinner({ size = "md", label, className, ...props }: SpinnerProps) {
    return (
        <span
            role={label ? "status" : undefined}
            aria-label={label}
            aria-hidden={label ? undefined : true}
            className={cn("text-primary inline-flex", className)}
            {...props}
        >
            <Loader2 className={cn("animate-spin", sizeClass[size])} />
            {label ? <span className='sr-only'>{label}</span> : null}
        </span>
    )
}
