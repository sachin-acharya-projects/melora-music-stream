import { cn } from "@/shared/lib/cn"
import { Dialog as DialogPrimitive } from "radix-ui"
import { X } from "lucide-react"
import { useRef, type ReactNode, type RefObject } from "react"

export interface DialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    /** Accessible title. Rendered in the header unless `hideHeader` is set. */
    title: ReactNode
    /** Optional description, announced by screen readers. */
    description?: ReactNode
    children?: ReactNode
    /** Extra classes for the panel (width, padding, layout). */
    className?: string
    /** Render the title visually hidden and skip the default header. */
    hideHeader?: boolean
    /** Optional content shown in the header next to the title. */
    headerExtra?: ReactNode
    /** Element to focus on open (defaults to the first form field, else the first focusable). */
    initialFocusRef?: RefObject<HTMLElement | null>
}

/**
 * Accessible modal: role="dialog", aria-modal, focus trap, Esc / backdrop to
 * close and focus restored to the trigger on close (Radix Dialog). Rendered in
 * a portal on the modal layer of the z-index scale, above the navbar and the
 * mini player.
 */
export function Dialog({
    open,
    onOpenChange,
    title,
    description,
    children,
    className,
    hideHeader = false,
    headerExtra,
    initialFocusRef,
}: DialogProps) {
    // Radix only restores focus to its own Trigger; our dialogs are controlled
    // from arbitrary buttons/menus, so remember what had focus and return there.
    const returnFocusRef = useRef<HTMLElement | null>(null)
    const contentRef = useRef<HTMLDivElement>(null)
    return (
        <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
            <DialogPrimitive.Portal>
                <DialogPrimitive.Overlay className='z-modal data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0 fixed inset-0 bg-black/60 backdrop-blur-sm' />
                <div className='z-modal pointer-events-none fixed inset-0 flex items-center justify-center p-4'>
                    <DialogPrimitive.Content
                        ref={contentRef}
                        className={cn(
                            "data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-90 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-90 pointer-events-auto relative w-full max-w-md overflow-hidden rounded-2xl border bg-white p-6 shadow-2xl focus:outline-none dark:border-white/10 dark:bg-black",
                            className,
                        )}
                        aria-modal='true'
                        {...(description ? {} : { "aria-describedby": undefined })}
                        onOpenAutoFocus={(event) => {
                            const active = document.activeElement
                            returnFocusRef.current =
                                active instanceof HTMLElement && active !== document.body
                                    ? active
                                    : null
                            // Prefer the requested element, else the first form
                            // field, over the header's close button.
                            const target =
                                initialFocusRef?.current ??
                                contentRef.current?.querySelector<HTMLElement>(
                                    "input:not([type=hidden]):not([disabled]), textarea, select",
                                )
                            if (target) {
                                event.preventDefault()
                                target.focus()
                            }
                        }}
                        onCloseAutoFocus={(event) => {
                            event.preventDefault()
                            const target = returnFocusRef.current
                            returnFocusRef.current = null
                            if (target?.isConnected) target.focus()
                        }}
                    >
                        {hideHeader ? (
                            <DialogPrimitive.Title className='sr-only'>
                                {title}
                            </DialogPrimitive.Title>
                        ) : (
                            <div className='mb-4 flex items-start justify-between gap-4'>
                                <div className='min-w-0'>
                                    <DialogPrimitive.Title className='text-lg font-bold dark:text-white'>
                                        {title}
                                    </DialogPrimitive.Title>
                                    {headerExtra}
                                </div>
                                <DialogClose />
                            </div>
                        )}
                        {description ? (
                            <DialogPrimitive.Description className='sr-only'>
                                {description}
                            </DialogPrimitive.Description>
                        ) : null}
                        {children}
                    </DialogPrimitive.Content>
                </div>
            </DialogPrimitive.Portal>
        </DialogPrimitive.Root>
    )
}

export function DialogClose({ className }: { className?: string }) {
    return (
        <DialogPrimitive.Close
            aria-label='Close'
            className={cn(
                "text-ink-400 hover:bg-ink-100 focus-visible:ring-ring cursor-pointer rounded-full p-1 focus-visible:ring-2 focus-visible:outline-none dark:hover:bg-white/5",
                className,
            )}
        >
            <X className='h-5 w-5' />
        </DialogPrimitive.Close>
    )
}
