import type { BugReport } from "@sachin-acharya-projects/bug-reporter"

import { BugSeverityBadge, BugStatusBadge } from "@/features/bug-reports"

export function AdminBugRow({ report, onOpen }: { report: BugReport; onOpen: () => void }) {
    return (
        <li>
            <button
                type='button'
                onClick={onOpen}
                className='flex w-full cursor-pointer flex-wrap items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-black/5 focus-visible:bg-black/5 focus-visible:outline-none dark:hover:bg-white/5 dark:focus-visible:bg-white/5'
            >
                <div className='min-w-0 flex-1'>
                    <p className='truncate font-semibold dark:text-white'>{report.title}</p>
                    <p className='text-fg-muted truncate text-sm'>
                        {report.description || "No description provided."}
                    </p>
                    <p className='text-ink-400 dark:text-ink-500 mt-0.5 text-xs'>
                        {new Date(report.created_at).toLocaleString()}
                    </p>
                </div>
                <div className='flex shrink-0 flex-wrap items-center gap-2'>
                    <BugSeverityBadge severity={report.severity} />
                    <BugStatusBadge status={report.status} />
                </div>
            </button>
        </li>
    )
}
