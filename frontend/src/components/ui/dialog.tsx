import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { useEffect, useRef, type ReactNode } from "react"

export interface DialogProps {
    open: boolean
    onClose: () => void
    title?: ReactNode
    children: ReactNode
    footer?: ReactNode
    className?: string
    /** Optional: hide close button */
    hideClose?: boolean
    /** aria label when title is omitted */
    ariaLabel?: string
}

export function Dialog({
    open,
    onClose,
    title,
    children,
    footer,
    className,
    hideClose,
    ariaLabel,
}: DialogProps) {
    const panelRef = useRef<HTMLDivElement>(null)
    const previousFocus = useRef<HTMLElement | null>(null)

    useEffect(() => {
        if (!open) return

        previousFocus.current = document.activeElement as HTMLElement | null

        const panel = panelRef.current
        const focusable = panel?.querySelectorAll<HTMLElement>(
            'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
        )
        focusable?.[0]?.focus()

        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                e.stopPropagation()
                onClose()
                return
            }
            if (e.key !== "Tab" || !panel) return

            const els = panel.querySelectorAll<HTMLElement>(
                'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
            )
            if (!els.length) return
            const first = els[0]
            const last = els[els.length - 1]
            if (e.shiftKey && document.activeElement === first) {
                e.preventDefault()
                last.focus()
            } else if (!e.shiftKey && document.activeElement === last) {
                e.preventDefault()
                first.focus()
            }
        }

        document.addEventListener("keydown", onKeyDown, true)
        return () => {
            document.removeEventListener("keydown", onKeyDown, true)
            previousFocus.current?.focus?.()
        }
    }, [open, onClose])

    if (!open) return null

    return (
        <div className='z-modal fixed inset-0 flex items-center justify-center p-4'>
            <button
                type='button'
                aria-label='Close dialog'
                onClick={onClose}
                className='absolute inset-0 cursor-default bg-black/60 backdrop-blur-sm'
            />
            <div
                ref={panelRef}
                role='dialog'
                aria-modal='true'
                aria-label={typeof title === "string" ? title : ariaLabel}
                className={cn(
                    "border-border bg-card text-card-foreground relative z-10 w-full max-w-md rounded-xl border p-5 shadow-lg",
                    className,
                )}
            >
                {(title || !hideClose) && (
                    <div className='mb-4 flex items-start justify-between gap-3'>
                        {title ? (
                            <h2 className='text-foreground text-lg font-semibold'>{title}</h2>
                        ) : (
                            <span />
                        )}
                        {!hideClose && (
                            <Button variant='ghost' size='sm' onClick={onClose} aria-label='Close'>
                                ✕
                            </Button>
                        )}
                    </div>
                )}
                <div className='text-muted-foreground text-sm'>{children}</div>
                {footer ? <div className='mt-5 flex justify-end gap-2'>{footer}</div> : null}
            </div>
        </div>
    )
}

export interface PaginationProps {
    page: number
    pageCount: number
    onPageChange: (page: number) => void
    className?: string
    label?: string
}

export function Pagination({
    page,
    pageCount,
    onPageChange,
    className,
    label = "Pagination",
}: PaginationProps) {
    if (pageCount <= 1) return null

    return (
        <nav
            aria-label={label}
            className={cn("mt-4 flex items-center justify-center gap-2", className)}
        >
            <Button
                variant='secondary'
                size='sm'
                onClick={() => onPageChange(page - 1)}
                disabled={page <= 1}
            >
                <ChevronLeft className='h-4 w-4' aria-hidden />
                Prev
            </Button>
            <span className='text-muted-foreground text-sm'>
                Page {page} of {pageCount}
            </span>
            <Button
                variant='secondary'
                size='sm'
                onClick={() => onPageChange(page + 1)}
                disabled={page >= pageCount}
            >
                Next
                <ChevronRight className='h-4 w-4' aria-hidden />
            </Button>
        </nav>
    )
}
