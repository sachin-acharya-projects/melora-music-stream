import { cn } from "@/shared/lib/cn"
import { DropdownMenu as Menu } from "radix-ui"
import type { ReactNode } from "react"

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
                        "z-modal w-56 overflow-hidden rounded-2xl border bg-white p-1.5 shadow-xl data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 dark:border-white/10 dark:bg-black",
                        className,
                    )}
                >
                    {children}
                </Menu.Content>
            </Menu.Portal>
        </Menu.Root>
    )
}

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

export function DropdownMenuSeparator() {
    return <Menu.Separator className='my-1 h-px bg-ink-100 dark:bg-white/10' />
}
