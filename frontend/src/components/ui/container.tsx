import { cn } from "@/lib/utils"
import type { ReactNode } from "react"

export interface ContainerProps {
    children: ReactNode
    /** narrow=720 · content=1120 (default) · wide=1440 */
    size?: "narrow" | "content" | "wide" | "full"
    className?: string
}

const sizeClass = {
    narrow: "max-w-narrow",
    content: "max-w-content",
    wide: "max-w-wide",
    full: "max-w-full",
} as const

export function Container({ children, size = "content", className }: ContainerProps) {
    return <div className={cn("mx-auto w-full px-4", sizeClass[size], className)}>{children}</div>
}
