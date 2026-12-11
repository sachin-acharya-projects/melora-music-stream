import { QueryClient } from "@tanstack/react-query"
import { isAxiosError } from "axios"

function shouldRetry(failureCount: number, error: unknown): boolean {
    // Client errors (auth, not found, validation) will not fix themselves.
    const status = isAxiosError(error) ? error.response?.status : undefined
    if (status !== undefined && status >= 400 && status < 500) return false
    return failureCount < 2
}

export function createQueryClient(): QueryClient {
    return new QueryClient({
        defaultOptions: {
            queries: {
                staleTime: 30_000,
                gcTime: 5 * 60_000,
                retry: shouldRetry,
                refetchOnWindowFocus: false,
            },
            mutations: {
                retry: false,
            },
        },
    })
}
