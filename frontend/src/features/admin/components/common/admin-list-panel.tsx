import type { LucideIcon } from "lucide-react"
import type { ReactNode } from "react"

import { EmptyState } from "@/shared/ui/empty-state"
import { Pagination } from "@/shared/ui/pagination"
import { type QueryLike, QueryState } from "@/shared/ui/query-state"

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
                    className='border-ink-200 bg-surface rounded-2xl border py-16 dark:border-white/10'
                />
            }
        >
            <div className='border-ink-200 bg-surface overflow-hidden rounded-2xl border dark:border-white/10'>
                <div className='border-ink-200 flex items-center justify-between border-b px-4 py-3 dark:border-white/10'>
                    <span className='text-fg-muted text-sm'>
                        {total} {noun}
                        {total === 1 ? "" : "s"}
                    </span>
                </div>
                <ul className='divide-ink-100 divide-y dark:divide-white/5'>{children}</ul>
            </div>
            <Pagination
                page={page}
                totalPages={totalPages}
                onPageChange={onPageChange}
                className='mt-6'
            />
        </QueryState>
    )
}
