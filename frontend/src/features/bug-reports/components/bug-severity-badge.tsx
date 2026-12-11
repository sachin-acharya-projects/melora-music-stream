import type { BugReportSeverity } from "@sachin-acharya-projects/bug-reporter"

import { SEVERITY_LABELS, SEVERITY_STYLES } from "@/features/bug-reports/lib/labels"

export function BugSeverityBadge({ severity }: { severity: BugReportSeverity }) {
    return (
        <span
            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${SEVERITY_STYLES[severity]}`}
        >
            {SEVERITY_LABELS[severity]}
        </span>
    )
}
