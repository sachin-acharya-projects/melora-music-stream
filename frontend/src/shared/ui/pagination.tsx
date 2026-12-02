import { cn } from "@/shared/lib/cn"
import { FOCUS_RING } from "@/shared/lib/focus-ring"
import { ChevronLeft, ChevronRight } from "lucide-react"

interface PaginationProps {
    page: number
    totalPages: number
    onPageChange: (page: number) => void
    className?: string
}

const BUTTON =
    "flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border bg-surface shadow-sm disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/10 dark:text-white"

export function Pagination({ page, totalPages, onPageChange, className }: PaginationProps) {
    if (totalPages <= 1) return null
    return (
        <nav
            aria-label='Pagination'
            className={cn("mt-8 flex items-center justify-center gap-4", className)}
        >
            <button
                type='button'
                aria-label='Previous page'
                onClick={() => onPageChange(Math.max(1, page - 1))}
                disabled={page <= 1}
                className={cn(BUTTON, FOCUS_RING)}
            >
                <ChevronLeft className='h-5 w-5' aria-hidden />
            </button>
            <span className='text-ink-500 text-sm font-medium' aria-live='polite'>
                Page {page} of {totalPages}
            </span>
            <button
                type='button'
                aria-label='Next page'
                onClick={() => onPageChange(Math.min(totalPages, page + 1))}
                disabled={page >= totalPages}
                className={cn(BUTTON, FOCUS_RING)}
            >
                <ChevronRight className='h-5 w-5' aria-hidden />
            </button>
        </nav>
    )
}
