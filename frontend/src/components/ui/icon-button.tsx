import { buttonVariants } from "@/components/ui/button-variants"
import { cn } from "@/lib/utils"
import { forwardRef, type ButtonHTMLAttributes, type ComponentType, type SVGProps } from "react"

type IconType = ComponentType<SVGProps<SVGSVGElement>>

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    /** Required for a11y — icon-only controls need an accessible name. */
    label: string
    icon: IconType
    size?: "sm" | "md" | "lg"
    variant?: "ghost" | "surface" | "primary" | "outline"
}

const sizeClass = {
    sm: "h-8 w-8",
    md: "h-10 w-10",
    lg: "h-12 w-12",
} as const

const variantClass = {
    ghost: "text-muted-foreground hover:bg-surface-2 hover:text-foreground",
    surface: "bg-surface-2 text-foreground hover:bg-surface-3 border border-border",
    primary: "bg-primary text-primary-foreground hover:bg-primary-hover",
    outline: "border border-border bg-transparent text-foreground hover:bg-surface-2",
} as const

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(
    (
        { className, label, icon: Icon, size = "md", variant = "ghost", type = "button", ...props },
        ref,
    ) => (
        <button
            ref={ref}
            type={type}
            aria-label={label}
            title={label}
            className={cn(
                buttonVariants({ variant: "ghost", size: "icon" }),
                sizeClass[size],
                variantClass[variant],
                "rounded-full p-0",
                className,
            )}
            {...props}
        >
            <Icon className={size === "lg" ? "h-5 w-5" : "h-4 w-4"} aria-hidden />
        </button>
    ),
)
IconButton.displayName = "IconButton"
