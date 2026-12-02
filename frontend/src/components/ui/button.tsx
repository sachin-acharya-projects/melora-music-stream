import { buttonVariants } from "@/components/ui/button-variants"
import { cn } from "@/lib/utils"
import { Loader2 } from "lucide-react"
import { forwardRef, type ButtonHTMLAttributes } from "react"

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: "primary" | "secondary" | "ghost" | "destructive" | "outline"
    size?: "sm" | "md" | "lg" | "icon" | "icon-sm"
    loading?: boolean
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
    (
        { className, variant = "primary", size = "md", loading, disabled, children, ...props },
        ref,
    ) => (
        <button
            ref={ref}
            className={cn(buttonVariants({ variant, size }), className)}
            disabled={disabled || loading}
            {...props}
        >
            {loading && <Loader2 className='h-4 w-4 animate-spin' aria-hidden />}
            {children}
        </button>
    ),
)
Button.displayName = "Button"
