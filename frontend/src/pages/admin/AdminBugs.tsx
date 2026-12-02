import AdminLayout from "@/components/admin/admin-layout"
import { BugSeverityBadge, BugStatusBadge } from "@/components/bug-reporter/badges"
import { bugReportsService } from "@/services/bug-reports.service"
import type {
    BugReport,
    BugReportSeverity,
    BugReportStatus,
} from "@sachin-acharya-projects/bug-reporter"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Bug, ChevronLeft, ChevronRight, Loader2, Trash2 } from "lucide-react"
import { useState } from "react"
import { toast } from "react-toastify"

const PAGE_SIZE = 20

interface FailedNetworkRequest {
    timestamp: string
    method: string
    url: string
    status: number | null
    duration_ms: number | null
    message: string
    request_payload: string | null
    response: string | null
}

const SEVERITY_FILTERS: (BugReportSeverity | "")[] = ["", "low", "medium", "high", "critical"]

const STATUS_FLOW: BugReportStatus[] = ["pending", "in_progress", "resolved"]

const STATUS_OPTIONS: { value: BugReportStatus; label: string }[] = [
    { value: "pending", label: "Pending" },
    { value: "in_progress", label: "In Progress" },
    { value: "resolved", label: "Resolved" },
]

export default function AdminBugs() {
    const queryClient = useQueryClient()
    const [statusFilter, setStatusFilter] = useState<BugReportStatus | "">("")
    const [severityFilter, setSeverityFilter] = useState<BugReportSeverity | "">("")
    const [page, setPage] = useState(1)
    const [detail, setDetail] = useState<BugReport | null>(null)
    const [lightbox, setLightbox] = useState<string | null>(null)

    const bugs = useQuery({
        queryKey: ["admin", "bugs", { status: statusFilter, severity: severityFilter, page }],
        queryFn: () =>
            bugReportsService.listAll({
                status: statusFilter || undefined,
                severity: severityFilter || undefined,
                page,
                page_size: PAGE_SIZE,
            }),
    })

    const invalidate = () => {
        queryClient.invalidateQueries({ queryKey: ["admin", "bugs"] })
    }

    const updateStatus = useMutation({
        mutationFn: ({ id, status }: { id: string; status: BugReportStatus }) =>
            bugReportsService.updateStatus(id, status),
        onSuccess: (report) => {
            setDetail(report)
            invalidate()
            toast.success(`Marked "${report.title}" as ${report.status}`)
        },
        onError: () => toast.error("Failed to update status"),
    })

    const remove = useMutation({
        mutationFn: (id: string) => bugReportsService.deleteReport(id),
        onSuccess: () => {
            setDetail(null)
            invalidate()
            toast.success("Bug report deleted")
        },
        onError: () => toast.error("Failed to delete bug report"),
    })

    const totalPages = Math.max(1, Math.ceil((bugs.data?.total ?? 0) / PAGE_SIZE))
    const items = bugs.data?.items ?? []

    return (
        <AdminLayout>
            <div className='mb-6'>
                <h1 className='text-foreground text-3xl font-bold'>
                    Bug <span className='text-primary'>Reports</span>
                </h1>
                <p className='text-muted-foreground mt-1 text-sm'>
                    Review user reports, update their status and clean up resolved ones
                </p>
            </div>

            <div className='mb-4 flex flex-wrap items-center gap-3'>
                <select
                    value={statusFilter}
                    onChange={(e) => {
                        setStatusFilter(e.target.value as BugReportStatus | "")
                        setPage(1)
                    }}
                    className='border-border bg-card text-foreground focus-visible:border-primary focus-visible:outline-ring h-11 cursor-pointer rounded-md border px-3 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2'
                >
                    <option value=''>All statuses</option>
                    {STATUS_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                            {option.label}
                        </option>
                    ))}
                </select>
                <select
                    value={severityFilter}
                    onChange={(e) => {
                        setSeverityFilter(e.target.value as BugReportSeverity | "")
                        setPage(1)
                    }}
                    className='border-border bg-card text-foreground focus-visible:border-primary focus-visible:outline-ring h-11 cursor-pointer rounded-md border px-3 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2'
                >
                    <option value=''>All severities</option>
                    {SEVERITY_FILTERS.filter((value) => value !== "").map((value) => (
                        <option key={value} value={value}>
                            {value.charAt(0).toUpperCase() + value.slice(1)}
                        </option>
                    ))}
                </select>
                <span className='text-muted-foreground text-sm'>
                    {bugs.data?.total ?? 0} report{(bugs.data?.total ?? 0) === 1 ? "" : "s"}
                </span>
            </div>

            {bugs.isLoading ? (
                <div className='flex justify-center pt-20'>
                    <Loader2 className='text-primary h-12 w-12 animate-spin' />
                </div>
            ) : items.length === 0 ? (
                <div className='bg-card border-border flex flex-col items-center gap-4 rounded-2xl border py-16 text-center'>
                    <span className='bg-primary-soft flex h-16 w-16 items-center justify-center rounded-full'>
                        <Bug className='text-primary h-7 w-7' />
                    </span>
                    <p className='text-muted-foreground text-sm'>
                        {statusFilter || severityFilter
                            ? "No reports match the filters"
                            : "No bug reports yet"}
                    </p>
                </div>
            ) : (
                <>
                    <div className='bg-card border-border overflow-hidden rounded-2xl border'>
                        <div className='divide-border divide-y'>
                            {items.map((report) => (
                                <div
                                    key={report.id}
                                    onClick={() => setDetail(report)}
                                    className='hover:bg-surface-2 flex cursor-pointer flex-wrap items-center gap-3 px-4 py-3 transition-colors'
                                >
                                    <div className='min-w-0 flex-1'>
                                        <p className='text-foreground truncate font-semibold'>
                                            {report.title}
                                        </p>
                                        <p className='text-muted-foreground truncate text-sm'>
                                            {report.description || "No description provided."}
                                        </p>
                                        <p className='text-muted-foreground mt-0.5 text-xs'>
                                            {new Date(report.created_at).toLocaleString()}
                                        </p>
                                    </div>
                                    <div className='flex shrink-0 flex-wrap items-center gap-2'>
                                        <BugSeverityBadge severity={report.severity} />
                                        <BugStatusBadge status={report.status} />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className='mt-6 flex items-center justify-center gap-3'>
                        <button
                            onClick={() => setPage((p) => Math.max(1, p - 1))}
                            disabled={page <= 1}
                            className='border-border bg-card text-foreground hover:border-primary/40 focus-visible:outline-ring flex h-10 cursor-pointer items-center gap-1 rounded-md border px-4 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-40'
                        >
                            <ChevronLeft className='h-4 w-4' />
                            Previous
                        </button>
                        <span className='text-muted-foreground text-sm'>
                            Page {page} of {totalPages}
                        </span>
                        <button
                            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                            disabled={page >= totalPages}
                            className='border-border bg-card text-foreground hover:border-primary/40 focus-visible:outline-ring flex h-10 cursor-pointer items-center gap-1 rounded-md border px-4 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-40'
                        >
                            Next
                            <ChevronRight className='h-4 w-4' />
                        </button>
                    </div>
                </>
            )}

            {detail && (
                <div
                    className='z-modal fixed inset-0 flex items-center justify-center bg-black/60 p-4'
                    onClick={() => setDetail(null)}
                >
                    <div
                        className='bg-card border-border max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border p-6'
                        role='dialog'
                        aria-modal='true'
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className='mb-4 flex items-start justify-between gap-4'>
                            <div>
                                <h2 className='text-foreground text-lg font-bold'>
                                    {detail.title}
                                </h2>
                                <div className='mt-2 flex flex-wrap items-center gap-2'>
                                    <BugSeverityBadge severity={detail.severity} />
                                    <BugStatusBadge status={detail.status} />
                                </div>
                            </div>
                            <button
                                onClick={() => setDetail(null)}
                                className='hover:bg-surface-3 text-muted-foreground bg-surface-2 flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors'
                                aria-label='Close'
                            >
                                ×
                            </button>
                        </div>

                        {detail.screenshot_url && (
                            <div className='border-border mb-4 overflow-hidden rounded-xl border'>
                                <button
                                    type='button'
                                    onClick={() => setLightbox(detail.screenshot_url)}
                                    className='group relative block w-full cursor-zoom-in'
                                    title='View full size'
                                >
                                    <img
                                        src={detail.screenshot_url}
                                        alt='Reported screenshot'
                                        className='w-full'
                                    />
                                    <span className='absolute right-2 bottom-2 rounded-md bg-black/60 px-2 py-1 text-[11px] font-semibold text-white opacity-0 transition-opacity group-hover:opacity-100'>
                                        View full size
                                    </span>
                                </button>
                            </div>
                        )}

                        <p className='text-foreground text-sm whitespace-pre-wrap'>
                            {detail.description || "No description provided."}
                        </p>

                        {(() => {
                            const context = (detail.network_context ?? null) as {
                                failed_requests?: FailedNetworkRequest[]
                            } | null
                            const requests = context?.failed_requests ?? []
                            if (requests.length === 0) return null
                            return (
                                <div className='mt-4'>
                                    <h3 className='text-foreground mb-2 text-sm font-bold'>
                                        Network context
                                        <span className='text-muted-foreground ml-2 font-normal'>
                                            {requests.length} failed request
                                            {requests.length === 1 ? "" : "s"}
                                        </span>
                                    </h3>
                                    <div className='space-y-3'>
                                        {requests.map((request, index) => (
                                            <div
                                                key={index}
                                                className='border-border overflow-hidden rounded-xl border'
                                            >
                                                <div className='border-border bg-surface-2 flex flex-wrap items-center gap-2 border-b px-3 py-2'>
                                                    <span className='bg-foreground text-background rounded px-1.5 py-0.5 font-mono text-[11px] font-semibold'>
                                                        {request.method}
                                                    </span>
                                                    <span className='text-foreground min-w-0 flex-1 truncate font-mono text-xs'>
                                                        {request.url}
                                                    </span>
                                                    <span
                                                        className={`rounded px-1.5 py-0.5 font-mono text-[11px] font-semibold ${
                                                            request.status
                                                                ? "bg-destructive/10 text-destructive"
                                                                : "bg-surface-3 text-muted-foreground"
                                                        }`}
                                                    >
                                                        {request.status ?? "network"}
                                                    </span>
                                                </div>
                                                <div className='space-y-1 px-3 py-2'>
                                                    <p className='text-muted-foreground text-[11px]'>
                                                        {request.message}
                                                        {request.duration_ms != null &&
                                                            ` · ${request.duration_ms}ms`}
                                                        {` · ${new Date(request.timestamp).toLocaleString()}`}
                                                    </p>
                                                    {request.request_payload && (
                                                        <pre className='bg-surface-2 text-muted-foreground max-h-24 overflow-auto rounded-lg px-2 py-1.5 font-mono text-[11px] break-all whitespace-pre-wrap'>
                                                            <span className='font-semibold'>
                                                                Request:
                                                            </span>{" "}
                                                            {request.request_payload}
                                                        </pre>
                                                    )}
                                                    {request.response && (
                                                        <pre className='bg-surface-2 text-muted-foreground max-h-24 overflow-auto rounded-lg px-2 py-1.5 font-mono text-[11px] break-all whitespace-pre-wrap'>
                                                            <span className='font-semibold'>
                                                                Response:
                                                            </span>{" "}
                                                            {request.response}
                                                        </pre>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )
                        })()}

                        <div className='border-border text-muted-foreground mt-4 border-t pt-3 text-xs'>
                            Submitted {new Date(detail.created_at).toLocaleString()}
                            {detail.resolved_at &&
                                ` · Resolved ${new Date(detail.resolved_at).toLocaleString()}`}
                        </div>

                        <div className='mt-4 flex flex-wrap items-center justify-between gap-3'>
                            <select
                                value={detail.status}
                                onChange={(e) => {
                                    const status = e.target.value as BugReportStatus
                                    const index = STATUS_FLOW.indexOf(status)
                                    void updateStatus.mutateAsync({
                                        id: detail.id,
                                        status: STATUS_FLOW[index],
                                    })
                                }}
                                disabled={updateStatus.isPending}
                                className='border-border bg-card text-foreground focus-visible:border-primary focus-visible:outline-ring h-11 cursor-pointer rounded-md border px-3 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2'
                            >
                                {STATUS_OPTIONS.map((option) => (
                                    <option key={option.value} value={option.value}>
                                        {option.label}
                                    </option>
                                ))}
                            </select>
                            <button
                                onClick={() => void remove.mutateAsync(detail.id)}
                                disabled={remove.isPending}
                                className='border-destructive/30 text-destructive hover:bg-destructive/10 bg-card flex h-11 cursor-pointer items-center gap-1.5 rounded-md border px-4 text-sm font-medium transition-colors disabled:opacity-50'
                            >
                                <Trash2 className='h-4 w-4' />
                                Delete
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {lightbox && (
                <div
                    className='z-toast fixed inset-0 flex items-center justify-center bg-black/90 p-4'
                    onClick={() => setLightbox(null)}
                >
                    <img
                        src={lightbox}
                        alt='Reported screenshot, full size'
                        draggable={false}
                        className='max-h-full max-w-full object-contain'
                        onClick={(e) => e.stopPropagation()}
                    />
                    <div className='absolute top-4 right-4 flex items-center gap-2'>
                        <a
                            href={lightbox}
                            target='_blank'
                            rel='noopener noreferrer'
                            className='bg-card/10 hover:bg-card/20 cursor-pointer rounded-full px-3 py-1.5 text-sm font-semibold text-white transition-colors'
                        >
                            Open in new tab
                        </a>
                        <button
                            onClick={() => setLightbox(null)}
                            className='bg-card/10 hover:bg-card/20 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-lg text-white transition-colors'
                            aria-label='Close full-size view'
                        >
                            ×
                        </button>
                    </div>
                </div>
            )}
        </AdminLayout>
    )
}
