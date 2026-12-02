import { BugSeverityBadge } from "@/features/bug-reports/components/bug-severity-badge"
import { BugStatusBadge } from "@/features/bug-reports/components/bug-status-badge"
import { Dialog } from "@/shared/ui/dialog"
import type { BugReport } from "@sachin-acharya-projects/bug-reporter"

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
            className='dark:bg-card max-h-[90vh] max-w-lg overflow-y-auto border-ink-200 shadow-none dark:border-white/10'
        >
            {report && (
                <>
                    {report.screenshot_url && (
                        <div className='mb-4 overflow-hidden rounded-xl border border-ink-200 dark:border-white/10'>
                            <img
                                src={report.screenshot_url}
                                alt='Reported screenshot'
                                className='w-full'
                            />
                        </div>
                    )}

                    <p className='text-sm whitespace-pre-wrap text-ink-700 dark:text-ink-300'>
                        {report.description || "No description provided."}
                    </p>

                    <div className='mt-4 border-t border-ink-100 pt-3 text-xs text-ink-400 dark:border-white/5 dark:text-ink-500'>
                        Submitted {new Date(report.created_at).toLocaleString()}
                        {report.resolved_at &&
                            ` · Resolved ${new Date(report.resolved_at).toLocaleString()}`}
                    </div>
                </>
            )}
        </Dialog>
    )
}
