import { FailedRequestCard } from "@/features/admin/components/bugs/failed-request-card"
import { BUG_STATUS_OPTIONS } from "@/features/admin/lib/bug-status-options"
import { failedRequestsOf } from "@/features/admin/lib/failed-request"
import { BugSeverityBadge, BugStatusBadge } from "@/features/bug-reports"
import { Dialog } from "@/shared/ui/dialog"
import { SortSelect } from "@/shared/ui/sort-select"
import type { BugReport, BugReportStatus } from "@sachin-acharya-projects/bug-reporter"
import { Trash2 } from "lucide-react"

interface AdminBugDialogProps {
    report: BugReport | null
    onClose: () => void
    onViewScreenshot: (src: string) => void
    onStatusChange: (status: BugReportStatus) => void
    onDelete: () => void
    isUpdating: boolean
    isDeleting: boolean
}

export function AdminBugDialog({
    report,
    onClose,
    onViewScreenshot,
    onStatusChange,
    onDelete,
    isUpdating,
    isDeleting,
}: AdminBugDialogProps) {
    const requests = report ? failedRequestsOf(report) : []
    return (
        <Dialog
            open={report !== null}
            onOpenChange={(open) => !open && onClose()}
            title={report?.title ?? "Bug report"}
            headerExtra={
                report && (
                    <div className='mt-2 flex flex-wrap items-center gap-2'>
                        <BugSeverityBadge severity={report.severity} />
                        <BugStatusBadge status={report.status} />
                    </div>
                )
            }
            className='dark:bg-card border-ink-200 max-h-[90vh] max-w-lg overflow-y-auto shadow-none dark:border-white/10'
        >
            {report && (
                <>
                    {report.screenshot_url && (
                        <div className='border-ink-200 mb-4 overflow-hidden rounded-xl border dark:border-white/10'>
                            <button
                                type='button'
                                onClick={() => onViewScreenshot(report.screenshot_url as string)}
                                className='group relative block w-full cursor-zoom-in'
                                title='View full size'
                            >
                                <img
                                    src={report.screenshot_url}
                                    alt='Reported screenshot'
                                    className='w-full'
                                />
                                <span className='absolute right-2 bottom-2 rounded-md bg-black/60 px-2 py-1 text-[11px] font-semibold text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100'>
                                    View full size
                                </span>
                            </button>
                        </div>
                    )}

                    <p className='text-ink-700 dark:text-ink-300 text-sm whitespace-pre-wrap'>
                        {report.description || "No description provided."}
                    </p>

                    {requests.length > 0 && (
                        <div className='mt-4'>
                            <h3 className='text-ink-700 dark:text-ink-300 mb-2 text-sm font-bold'>
                                Network context
                                <span className='text-ink-400 ml-2 font-normal'>
                                    {requests.length} failed request
                                    {requests.length === 1 ? "" : "s"}
                                </span>
                            </h3>
                            <ul className='space-y-3'>
                                {requests.map((request, index) => (
                                    <FailedRequestCard key={index} request={request} />
                                ))}
                            </ul>
                        </div>
                    )}

                    <div className='border-ink-100 text-ink-400 dark:text-ink-500 mt-4 border-t pt-3 text-xs dark:border-white/5'>
                        Submitted {new Date(report.created_at).toLocaleString()}
                        {report.resolved_at &&
                            ` · Resolved ${new Date(report.resolved_at).toLocaleString()}`}
                    </div>

                    <div className='mt-4 flex flex-wrap items-center justify-between gap-3'>
                        <SortSelect
                            value={report.status}
                            onChange={(value) => onStatusChange(value as BugReportStatus)}
                            options={BUG_STATUS_OPTIONS}
                            disabled={isUpdating}
                        />
                        <button
                            type='button'
                            onClick={onDelete}
                            disabled={isDeleting}
                            className='border-brand-200 text-primary-hover hover:bg-primary-soft focus-visible:ring-ring dark:border-brand-900 dark:hover:bg-brand-950 flex h-11 cursor-pointer items-center gap-1.5 rounded-xl border bg-white px-4 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none disabled:opacity-50 dark:bg-black'
                        >
                            <Trash2 className='h-4 w-4' aria-hidden />
                            Delete
                        </button>
                    </div>
                </>
            )}
        </Dialog>
    )
}
