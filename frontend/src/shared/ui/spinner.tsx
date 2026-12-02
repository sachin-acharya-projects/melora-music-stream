import { cn } from "@/shared/lib/cn"
import { Loader2 } from "lucide-react"

const SIZES = {
    sm: "h-4 w-4",
    md: "h-6 w-6",
    lg: "h-8 w-8",
    xl: "h-12 w-12",
} as const

interface SpinnerProps {
    size?: keyof typeof SIZES
    className?: string
    label?: string
}

export function Spinner({ size = "md", className, label = "Loading" }: SpinnerProps) {
    return (
        <Loader2
            role='status'
            aria-label={label}
            className={cn("animate-spin text-primary", SIZES[size], className)}
        />
    )
}
