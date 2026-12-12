/** The backend's `{"detail": "..."}` message from an axios error, if present. */
export function getApiErrorDetail(error: unknown): string | undefined {
    if (typeof error !== "object" || error === null) return undefined
    const detail = (error as { response?: { data?: { detail?: unknown } } }).response?.data?.detail
    return typeof detail === "string" && detail ? detail : undefined
}
