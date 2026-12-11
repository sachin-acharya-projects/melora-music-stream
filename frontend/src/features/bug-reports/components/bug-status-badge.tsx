import type { BugReportStatus } from "@sachin-acharya-projects/bug-reporter"

import { STATUS_LABELS, STATUS_STYLES } from "@/features/bug-reports/lib/labels"

export function BugStatusBadge({ status }: { status: BugReportStatus }) {
    return (
        <span
            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_STYLES[status]}`}
        >
            {STATUS_LABELS[status]}
        </span>
    )
}
