import { queryOptions } from "@tanstack/react-query"

import { bugReportsService } from "@/features/bug-reports/api"

/** Query keys owned by the bug-reports feature. */
export const bugReportsKeys = {
    all: ["bugs"] as const,
    mine: () => [...bugReportsKeys.all, "mine"] as const,
}

export const bugReportsQueries = {
    mine: () =>
        queryOptions({
            queryKey: bugReportsKeys.mine(),
            queryFn: () => bugReportsService.getMyReports(),
        }),
}
