import { cn } from "@/lib/utils"
import { forwardRef, type InputHTMLAttributes } from "react"

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
    /** Visually hide label but keep it for screen readers */
    label?: string
    hideLabel?: boolean
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
    ({ className, type = "text", label, hideLabel, id, ...props }, ref) => {
        const inputId =
            id ?? (label ? `input-${label.toLowerCase().replace(/\s+/g, "-")}` : undefined)
        return (
            <div className='w-full'>
                {label && (
                    <label
                        htmlFor={inputId}
                        className={cn(
                            "text-foreground mb-1.5 block text-sm font-medium",
                            hideLabel && "sr-only",
                        )}
                    >
                        {label}
                    </label>
                )}
                <input
                    ref={ref}
                    id={inputId}
                    type={type}
                    className={cn(
                        "border-input bg-surface-2 text-foreground placeholder:text-muted-foreground focus-visible:border-primary focus-visible:outline-ring h-11 w-full rounded-md border px-3 text-sm transition-colors duration-[150ms] ease-out focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
                        className,
                    )}
                    {...props}
                />
            </div>
        )
    },
)
Input.displayName = "Input"
