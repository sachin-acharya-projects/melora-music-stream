import { cva, type VariantProps } from "class-variance-authority"

export const buttonVariants = cva(
    "inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors duration-[150ms] ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50",
    {
        variants: {
            variant: {
                primary: "bg-primary text-primary-foreground hover:bg-primary-hover",
                secondary: "border border-border bg-surface-2 text-foreground hover:bg-surface-3",
                ghost: "text-muted-foreground hover:bg-surface-2 hover:text-foreground",
                destructive: "bg-destructive text-destructive-foreground hover:opacity-90",
                outline: "border border-border text-foreground hover:bg-surface-2",
            },
            size: {
                sm: "h-8 px-3 text-xs",
                md: "h-10 px-4",
                lg: "h-12 px-6 text-base",
                icon: "h-10 w-10 p-0",
                "icon-sm": "h-8 w-8 p-0",
            },
        },
        defaultVariants: {
            variant: "primary",
            size: "md",
        },
    },
)

export type ButtonVariant = VariantProps<typeof buttonVariants>["variant"]
export type ButtonSize = VariantProps<typeof buttonVariants>["size"]
