import { BugReportDialog } from "@/features/bug-reports/components/bug-report-dialog"
import { BugReportListItem } from "@/features/bug-reports/components/bug-report-list-item"
import { QueryState } from "@/shared/ui/query-state"
import { useTitle } from "@/shared/hooks/use-title"
import { bugReportsService } from "@/features/bug-reports/api"
import { useQuery } from "@tanstack/react-query"
import { Bug } from "lucide-react"
import { useState } from "react"
import { useNavigate } from "react-router-dom"

export default function ReportedBugsPage() {
    useTitle("Reported Bugs")

    const [selectedId, setSelectedId] = useState<string | null>(null)
    const navigate = useNavigate()

    const reportsQuery = useQuery({
        queryKey: ["bugs", "mine"],
        queryFn: () => bugReportsService.getMyReports(),
    })

    const reports = reportsQuery.data ?? []
    const selected = reports.find((report) => report.id === selectedId)

    return (
        <div className='mx-auto max-w-3xl px-4 pt-4 pb-40'>
            <div className='mb-8 flex items-center gap-4'>
                <span className='bg-primary flex h-14 w-14 items-center justify-center rounded-2xl text-white'>
                    <Bug className='h-7 w-7' />
                </span>
                <div>
                    <h1 className='text-3xl font-bold dark:text-white'>
                        Reported <span className='text-primary'>Bugs</span>
                    </h1>
                    <p className='text-fg-muted mt-1 text-sm'>
                        Track the bug reports you submitted and their status
                    </p>
                </div>
            </div>

            <QueryState query={reportsQuery}>
                {reports.length === 0 ? (
                    <div className='border-line bg-surface flex flex-col items-center gap-4 rounded-2xl border py-16 text-center'>
                        <span className='bg-brand-100 dark:bg-brand-950 flex h-16 w-16 items-center justify-center rounded-full'>
                            <Bug className='text-primary h-7 w-7' />
                        </span>
                        <p className='text-fg-muted text-sm'>You haven't reported any bugs yet</p>
                        <p className='text-fg-subtle text-xs'>
                            Use the red "Report a bug" button at the bottom-right of any page.
                        </p>
                    </div>
                ) : (
                    <>
                        <div className='border-line bg-surface overflow-hidden rounded-2xl border'>
                            <div className='border-line flex items-center justify-between border-b px-4 py-3'>
                                <span className='text-fg-muted text-sm'>
                                    {reports.length} report{reports.length === 1 ? "" : "s"}
                                </span>
                            </div>
                            <div className='divide-ink-100 divide-y dark:divide-white/5'>
                                {reports.map((report) => (
                                    <BugReportListItem
                                        key={report.id}
                                        report={report}
                                        onOpen={() => setSelectedId(report.id)}
                                    />
                                ))}
                            </div>
                        </div>

                        <div className='mt-6 flex justify-center'>
                            <button
                                onClick={() => navigate("/")}
                                className='border-line text-fg-soft hover:border-brand-300 cursor-pointer rounded-xl border bg-white px-5 py-2.5 text-sm font-medium transition-colors dark:bg-black'
                            >
                                Back to browsing
                            </button>
                        </div>
                    </>
                )}
            </QueryState>

            <BugReportDialog report={selected} onClose={() => setSelectedId(null)} />
        </div>
    )
}
