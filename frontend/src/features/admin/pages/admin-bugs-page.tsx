import type { BugReportSeverity, BugReportStatus } from "@sachin-acharya-projects/bug-reporter"
import { Bug } from "lucide-react"

import { AdminLayout } from "@/features/admin/components/admin-layout"
import { AdminBugDialog } from "@/features/admin/components/bugs/admin-bug-dialog"
import { AdminBugRow } from "@/features/admin/components/bugs/admin-bug-row"
import { ScreenshotLightbox } from "@/features/admin/components/bugs/screenshot-lightbox"
import { AdminPageHeader } from "@/features/admin/components/common/admin-page-header"
import { useAdminBugsPage } from "@/features/admin/hooks/use-admin-bugs-page"
import { BUG_STATUS_OPTIONS } from "@/features/admin/lib/bug-status-options"
import { useTitle } from "@/shared/hooks/use-title"
import { EmptyState } from "@/shared/ui/empty-state"
import { Pagination } from "@/shared/ui/pagination"
import { QueryState } from "@/shared/ui/query-state"
import { SortSelect } from "@/shared/ui/sort-select"

const SEVERITY_OPTIONS: { value: BugReportSeverity | ""; label: string }[] = [
    { value: "", label: "All severities" },
    { value: "low", label: "Low" },
    { value: "medium", label: "Medium" },
    { value: "high", label: "High" },
    { value: "critical", label: "Critical" },
]

export default function AdminBugsPage() {
    useTitle("Admin · Bug reports")
    const page = useAdminBugsPage()
    const { detail } = page

    return (
        <AdminLayout>
            <AdminPageHeader
                title='Bug'
                accent='Reports'
                description='Review user reports, update their status and clean up resolved ones'
            />

            <div className='mb-4 flex flex-wrap items-center gap-3'>
                <SortSelect
                    value={page.statusFilter}
                    onChange={(value) => page.setStatusFilter(value as BugReportStatus | "")}
                    options={[{ value: "", label: "All statuses" }, ...BUG_STATUS_OPTIONS]}
                />
                <SortSelect
                    value={page.severityFilter}
                    onChange={(value) => page.setSeverityFilter(value as BugReportSeverity | "")}
                    options={SEVERITY_OPTIONS}
                />
                <span className='text-fg-muted text-sm'>
                    {page.total} report{page.total === 1 ? "" : "s"}
                </span>
            </div>

            <QueryState
                query={page.bugs}
                isEmpty={page.items.length === 0}
                empty={
                    <EmptyState
                        icon={Bug}
                        title={
                            page.statusFilter || page.severityFilter
                                ? "No reports match the filters"
                                : "No bug reports yet"
                        }
                        className='border-ink-200 bg-surface rounded-2xl border py-16 dark:border-white/10'
                    />
                }
            >
                <ul className='divide-ink-100 border-ink-200 bg-surface divide-y overflow-hidden rounded-2xl border dark:divide-white/5 dark:border-white/10'>
                    {page.items.map((report) => (
                        <AdminBugRow
                            key={report.id}
                            report={report}
                            onOpen={() => page.setDetail(report)}
                        />
                    ))}
                </ul>
                <Pagination
                    page={page.page}
                    totalPages={page.totalPages}
                    onPageChange={page.setPage}
                    className='mt-6'
                />
            </QueryState>

            <AdminBugDialog
                report={detail}
                onClose={() => page.setDetail(null)}
                onViewScreenshot={page.setLightbox}
                onStatusChange={(status) => {
                    if (detail) page.updateStatus.mutate({ id: detail.id, status })
                }}
                onDelete={() => {
                    if (detail) page.remove.mutate(detail.id)
                }}
                isUpdating={page.updateStatus.isPending}
                isDeleting={page.remove.isPending}
            />
            <ScreenshotLightbox src={page.lightbox} onClose={() => page.setLightbox(null)} />
        </AdminLayout>
    )
}
