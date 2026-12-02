import type { BugReport } from "@sachin-acharya-projects/bug-reporter"

export interface FailedNetworkRequest {
    timestamp: string
    method: string
    url: string
    status: number | null
    duration_ms: number | null
    message: string
    request_payload: string | null
    response: string | null
}

/** Failed requests captured by the bug reporter, if any. */
export function failedRequestsOf(report: BugReport): FailedNetworkRequest[] {
    const context = (report.network_context ?? null) as {
        failed_requests?: FailedNetworkRequest[]
    } | null
    return context?.failed_requests ?? []
}
