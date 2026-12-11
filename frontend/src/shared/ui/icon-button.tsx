import { type ButtonHTMLAttributes, forwardRef } from "react"

import { cn } from "@/shared/lib/cn"
import { FOCUS_RING } from "@/shared/lib/focus-ring"

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    /** Required: icon-only buttons need an accessible name. */
    "aria-label": string
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
    { className, type = "button", ...props },
    ref,
) {
    return (
        <button
            ref={ref}
            type={type}
            className={cn(
                "inline-flex cursor-pointer items-center justify-center rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-50",
                FOCUS_RING,
                className,
            )}
            {...props}
        />
    )
})
