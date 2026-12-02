import { useEffect } from "react"
import { useSearchParams } from "react-router-dom"

/**
 * Current page from the `?page=` search param, clamped to `totalPages`. The
 * param is dropped when pagination is off or on page 1, and corrected when
 * it points past the last page.
 */
export function usePageParam(totalPages: number, enabled: boolean) {
    const [searchParams, setSearchParams] = useSearchParams()
    const requested = Number.parseInt(searchParams.get("page") ?? "1", 10)
    const currentPage = Number.isInteger(requested) && requested > 0 ? requested : 1
    const page = Math.min(currentPage, totalPages)

    useEffect(() => {
        if (!enabled || page === 1) {
            if (searchParams.has("page")) {
                setSearchParams(
                    (params) => {
                        params.delete("page")
                        return params
                    },
                    { replace: true },
                )
            }
            return
        }
        if (currentPage !== page) {
            setSearchParams(
                (params) => {
                    params.set("page", String(page))
                    return params
                },
                { replace: true },
            )
        }
    }, [currentPage, enabled, page, searchParams, setSearchParams])

    const setPage = (next: number) => {
        setSearchParams((params) => {
            if (next <= 1) params.delete("page")
            else params.set("page", String(next))
            return params
        })
    }

    return { page, setPage }
}
