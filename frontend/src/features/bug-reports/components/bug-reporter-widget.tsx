import { BugReporter } from "@sachin-acharya-projects/bug-reporter"

import { getFailedNetworkRequests } from "@/shared/api/http"
import { tokenStorage } from "@/shared/api/token-storage"
import { API_BASE_URL, BUG_REPORTER_ENABLED } from "@/shared/config"

const CONFIG = {
    apiBaseUrl: API_BASE_URL,
    getAuthHeaders: () => ({
        Authorization: `Bearer ${tokenStorage.getAccessToken()}`,
    }),
    getNetworkContext: () => ({
        failed_requests: getFailedNetworkRequests(),
    }),
}

export function BugReporterWidget() {
    if (!BUG_REPORTER_ENABLED) return null
    return <BugReporter config={CONFIG} />
}
