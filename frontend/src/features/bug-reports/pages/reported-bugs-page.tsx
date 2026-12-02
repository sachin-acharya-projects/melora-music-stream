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
                <span className='flex h-14 w-14 items-center justify-center rounded-2xl bg-red-500 text-white'>
                    <Bug className='h-7 w-7' />
                </span>
                <div>
                    <h1 className='text-3xl font-bold dark:text-white'>
                        Reported <span className='text-red-500'>Bugs</span>
                    </h1>
                    <p className='mt-1 text-sm text-gray-500 dark:text-gray-400'>
                        Track the bug reports you submitted and their status
                    </p>
                </div>
            </div>

            <QueryState query={reportsQuery}>
            {reports.length === 0 ? (
                <div className='dark:bg-card flex flex-col items-center gap-4 rounded-2xl border border-gray-200 bg-white py-16 text-center dark:border-white/10'>
                    <span className='flex h-16 w-16 items-center justify-center rounded-full bg-red-100 dark:bg-red-950'>
                        <Bug className='h-7 w-7 text-red-500' />
                    </span>
                    <p className='text-sm text-gray-500 dark:text-gray-400'>
                        You haven't reported any bugs yet
                    </p>
                    <p className='text-xs text-gray-400 dark:text-gray-500'>
                        Use the red "Report a bug" button at the bottom-right of any page.
                    </p>
                </div>
            ) : (
                <>
                    <div className='dark:bg-card overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-white/10'>
                        <div className='flex items-center justify-between border-b border-gray-200 px-4 py-3 dark:border-white/10'>
                            <span className='text-sm text-gray-500 dark:text-gray-400'>
                                {reports.length} report{reports.length === 1 ? "" : "s"}
                            </span>
                        </div>
                        <div className='divide-y divide-gray-100 dark:divide-white/5'>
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
                            className='cursor-pointer rounded-xl border border-gray-200 bg-white px-5 py-2.5 text-sm font-medium text-gray-700 transition-colors hover:border-red-300 dark:border-white/10 dark:bg-black dark:text-gray-300'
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
