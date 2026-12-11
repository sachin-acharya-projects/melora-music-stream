import { DropdownMenu as Menu } from "radix-ui"
import type { ReactNode } from "react"

import { cn } from "@/shared/lib/cn"

interface DropdownMenuProps {
    trigger: ReactNode
    children: ReactNode
    align?: "start" | "center" | "end"
    side?: "top" | "right" | "bottom" | "left"
    className?: string
    open?: boolean
    onOpenChange?: (open: boolean) => void
}

/** Accessible menu (roving focus, typeahead, Esc, focus return) on the modal layer. */
export function DropdownMenu({
    trigger,
    children,
    align = "end",
    side = "bottom",
    className,
    open,
    onOpenChange,
}: DropdownMenuProps) {
    return (
        <Menu.Root open={open} onOpenChange={onOpenChange} modal={false}>
            <Menu.Trigger asChild>{trigger}</Menu.Trigger>
            <Menu.Portal>
                <Menu.Content
                    align={align}
                    side={side}
                    sideOffset={8}
                    collisionPadding={8}
                    className={cn(
                        "z-modal data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 w-56 overflow-hidden rounded-2xl border bg-white p-1.5 shadow-xl dark:border-white/10 dark:bg-black",
                        className,
                    )}
                >
                    {children}
                </Menu.Content>
            </Menu.Portal>
        </Menu.Root>
    )
}
