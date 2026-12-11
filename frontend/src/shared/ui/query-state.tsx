import type { ReactNode } from "react"

import { ErrorState } from "@/shared/ui/error-state"
import { Spinner } from "@/shared/ui/spinner"

export interface QueryLike {
    isLoading: boolean
    isError: boolean
    refetch?: () => unknown
}

interface QueryStateProps {
    query: QueryLike
    /** Rendered while the first load is in flight (defaults to a spinner). */
    loading?: ReactNode
    /** Rendered when the query succeeded but has nothing to show. */
    empty?: ReactNode
    isEmpty?: boolean
    errorTitle?: string
    errorClassName?: string
    children: ReactNode
}

/** Loading skeleton / error with retry / empty / content, for any query. */
export function QueryState({
    query,
    loading,
    empty,
    isEmpty = false,
    errorTitle,
    errorClassName,
    children,
}: QueryStateProps) {
    if (query.isLoading) {
        return (
            <>
                {loading ?? (
                    <div className='flex justify-center pt-20'>
                        <Spinner size='xl' />
                    </div>
                )}
            </>
        )
    }
    if (query.isError) {
        return (
            <ErrorState
                title={errorTitle}
                className={errorClassName}
                onRetry={query.refetch ? () => void query.refetch?.() : undefined}
            />
        )
    }
    if (isEmpty && empty) return <>{empty}</>
    return <>{children}</>
}
