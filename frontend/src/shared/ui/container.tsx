import { cn } from "@/shared/lib/cn"
import type { ReactNode } from "react"

const WIDTHS = {
    narrow: "max-w-225",
    content: "max-w-375",
    full: "max-w-none",
} as const

interface ContainerProps {
    width?: keyof typeof WIDTHS
    className?: string
    children: ReactNode
}

/** Page container: centered column with the standard gutters and player clearance. */
export function Container({ width = "full", className, children }: ContainerProps) {
    return (
        <div className={cn("mx-auto w-full px-4 pt-4 pb-page-end", WIDTHS[width], className)}>
            {children}
        </div>
    )
}
