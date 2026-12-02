import { BugSeverityBadge } from "@/features/bug-reports/components/bug-severity-badge"
import { BugStatusBadge } from "@/features/bug-reports/components/bug-status-badge"
import type { BugReport } from "@sachin-acharya-projects/bug-reporter"
import { ChevronRight } from "lucide-react"

export function BugReportListItem({ report, onOpen }: { report: BugReport; onOpen: () => void }) {
    return (
        <button
            type='button'
            onClick={onOpen}
            className='flex w-full items-center gap-4 px-4 py-4 text-left transition-colors hover:bg-black/5 focus-visible:bg-black/5 focus-visible:outline-none dark:hover:bg-white/5 dark:focus-visible:bg-white/5'
        >
            <div className='min-w-0 flex-1'>
                <div className='flex flex-wrap items-center gap-2'>
                    <p className='truncate font-semibold dark:text-white'>{report.title}</p>
                    <BugSeverityBadge severity={report.severity} />
                </div>
                <p className='mt-1 line-clamp-2 text-sm text-fg-muted'>
                    {report.description || "No description provided."}
                </p>
                <p className='mt-1 text-xs text-ink-400 dark:text-ink-500'>
                    {new Date(report.created_at).toLocaleString()}
                </p>
            </div>
            <div className='flex shrink-0 items-center gap-3'>
                <BugStatusBadge status={report.status} />
                <ChevronRight className='h-4 w-4 text-ink-400' aria-hidden />
            </div>
        </button>
    )
}
