import { EmptyState } from "@/shared/ui/empty-state"
import { Pagination } from "@/shared/ui/pagination"
import { QueryState, type QueryLike } from "@/shared/ui/query-state"
import type { LucideIcon } from "lucide-react"
import type { ReactNode } from "react"

interface AdminListPanelProps {
    query: QueryLike
    total: number
    noun: string
    isEmpty: boolean
    emptyIcon: LucideIcon
    emptyText: string
    page: number
    totalPages: number
    onPageChange: (page: number) => void
    children: ReactNode
}

/** Bordered list with a count header, loading/error/empty states and pagination. */
export function AdminListPanel({
    query,
    total,
    noun,
    isEmpty,
    emptyIcon,
    emptyText,
    page,
    totalPages,
    onPageChange,
    children,
}: AdminListPanelProps) {
    return (
        <QueryState
            query={query}
            isEmpty={isEmpty}
            empty={
                <EmptyState
                    icon={emptyIcon}
                    title={emptyText}
                    className='rounded-2xl border border-ink-200 bg-surface py-16 dark:border-white/10'
                />
            }
        >
            <div className='overflow-hidden rounded-2xl border border-ink-200 bg-surface dark:border-white/10'>
                <div className='flex items-center justify-between border-b border-ink-200 px-4 py-3 dark:border-white/10'>
                    <span className='text-sm text-fg-muted'>
                        {total} {noun}
                        {total === 1 ? "" : "s"}
                    </span>
                </div>
                <ul className='divide-y divide-ink-100 dark:divide-white/5'>{children}</ul>
            </div>
            <Pagination page={page} totalPages={totalPages} onPageChange={onPageChange} className='mt-6' />
        </QueryState>
    )
}
