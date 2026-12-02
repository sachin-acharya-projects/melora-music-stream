import type { BugReportStatus } from "@sachin-acharya-projects/bug-reporter"

export const BUG_STATUS_OPTIONS: { value: BugReportStatus; label: string }[] = [
    { value: "pending", label: "Pending" },
    { value: "in_progress", label: "In Progress" },
    { value: "resolved", label: "Resolved" },
]
