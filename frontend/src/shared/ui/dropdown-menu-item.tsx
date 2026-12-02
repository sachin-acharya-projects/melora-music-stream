import { cn } from "@/shared/lib/cn"
import { DropdownMenu as Menu } from "radix-ui"
import type { ReactNode } from "react"

interface DropdownMenuItemProps {
    onSelect: () => void
    children: ReactNode
    destructive?: boolean
    disabled?: boolean
    className?: string
}

export function DropdownMenuItem({
    onSelect,
    children,
    destructive = false,
    disabled,
    className,
}: DropdownMenuItemProps) {
    return (
        <Menu.Item
            onSelect={onSelect}
            disabled={disabled}
            className={cn(
                "flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium outline-none select-none data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50",
                destructive
                    ? "text-primary-hover data-[highlighted]:bg-primary-soft dark:data-[highlighted]:bg-primary/10"
                    : "text-ink-700 data-[highlighted]:bg-ink-100 dark:text-ink-300 dark:data-[highlighted]:bg-white/5",
                className,
            )}
        >
            {children}
        </Menu.Item>
    )
}
