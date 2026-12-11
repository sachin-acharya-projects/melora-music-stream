import type { BugReport } from "@sachin-acharya-projects/bug-reporter"

import { BugSeverityBadge } from "@/features/bug-reports/components/bug-severity-badge"
import { BugStatusBadge } from "@/features/bug-reports/components/bug-status-badge"
import { Dialog } from "@/shared/ui/dialog"

interface BugReportDialogProps {
    report: BugReport | undefined
    onClose: () => void
}

export function BugReportDialog({ report, onClose }: BugReportDialogProps) {
    return (
        <Dialog
            open={report !== undefined}
            onOpenChange={(open) => !open && onClose()}
            title={report?.title ?? "Bug report"}
            headerExtra={
                report ? (
                    <div className='mt-2 flex flex-wrap items-center gap-2'>
                        <BugSeverityBadge severity={report.severity} />
                        <BugStatusBadge status={report.status} />
                    </div>
                ) : null
            }
            className='dark:bg-card border-ink-200 max-h-[90vh] max-w-lg overflow-y-auto shadow-none dark:border-white/10'
        >
            {report && (
                <>
                    {report.screenshot_url && (
                        <div className='border-ink-200 mb-4 overflow-hidden rounded-xl border dark:border-white/10'>
                            <img
                                src={report.screenshot_url}
                                alt='Reported screenshot'
                                className='w-full'
                            />
                        </div>
                    )}

                    <p className='text-ink-700 dark:text-ink-300 text-sm whitespace-pre-wrap'>
                        {report.description || "No description provided."}
                    </p>

                    <div className='border-ink-100 text-ink-400 dark:text-ink-500 mt-4 border-t pt-3 text-xs dark:border-white/5'>
                        Submitted {new Date(report.created_at).toLocaleString()}
                        {report.resolved_at &&
                            ` · Resolved ${new Date(report.resolved_at).toLocaleString()}`}
                    </div>
                </>
            )}
        </Dialog>
    )
}
