import type { ReactNode } from "react"

import { cn } from "@/shared/lib/cn"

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
        <div className={cn("pb-page-end mx-auto w-full px-4 pt-4", WIDTHS[width], className)}>
            {children}
        </div>
    )
}
