import type {
    BugReport,
    BugReportSeverity,
    BugReportStatus,
} from "@sachin-acharya-projects/bug-reporter"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useState } from "react"
import { toast } from "react-toastify"

import { adminKeys, adminQueries, BUGS_PAGE_SIZE } from "@/features/admin/queries"
import { bugReportsService } from "@/features/bug-reports"

/** State, query and mutations for the admin bug reports page. */
export function useAdminBugsPage() {
    const queryClient = useQueryClient()
    const [statusFilter, setStatusFilterState] = useState<BugReportStatus | "">("")
    const [severityFilter, setSeverityFilterState] = useState<BugReportSeverity | "">("")
    const [page, setPage] = useState(1)
    const [detail, setDetail] = useState<BugReport | null>(null)
    const [lightbox, setLightbox] = useState<string | null>(null)

    const bugs = useQuery(
        adminQueries.bugs({ status: statusFilter, severity: severityFilter, page }),
    )

    const invalidate = () => queryClient.invalidateQueries({ queryKey: adminKeys.bugs() })

    const updateStatus = useMutation({
        mutationFn: ({ id, status }: { id: string; status: BugReportStatus }) =>
            bugReportsService.updateStatus(id, status),
        onSuccess: (report) => {
            setDetail(report)
            void invalidate()
            toast.success(`Marked "${report.title}" as ${report.status}`)
        },
        onError: () => toast.error("Failed to update status"),
    })

    const remove = useMutation({
        mutationFn: (id: string) => bugReportsService.deleteReport(id),
        onSuccess: () => {
            setDetail(null)
            void invalidate()
            toast.success("Bug report deleted")
        },
        onError: () => toast.error("Failed to delete bug report"),
    })

    return {
        bugs,
        items: bugs.data?.items ?? [],
        total: bugs.data?.total ?? 0,
        totalPages: Math.max(1, Math.ceil((bugs.data?.total ?? 0) / BUGS_PAGE_SIZE)),
        page,
        setPage,
        statusFilter,
        setStatusFilter: (value: BugReportStatus | "") => {
            setStatusFilterState(value)
            setPage(1)
        },
        severityFilter,
        setSeverityFilter: (value: BugReportSeverity | "") => {
            setSeverityFilterState(value)
            setPage(1)
        },
        detail,
        setDetail,
        lightbox,
        setLightbox,
        updateStatus,
        remove,
    }
}
