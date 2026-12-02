import { BugSeverityBadge, BugStatusBadge } from "@/components/bug-reporter/badges"
import { useTitle } from "@/hooks/useTitle"
import { bugReportsService } from "@/services/bug-reports.service"
import { useQuery } from "@tanstack/react-query"
import { Bug, ChevronRight, Loader2, X } from "lucide-react"
import { useState } from "react"
import { useNavigate } from "react-router-dom"

export default function ReportedBugs() {
    useTitle("Reported Bugs")

    const [selectedId, setSelectedId] = useState<string | null>(null)
    const navigate = useNavigate()

    const { data: reports = [], isLoading } = useQuery({
        queryKey: ["bugs", "mine"],
        queryFn: () => bugReportsService.getMyReports(),
    })

    const selected = reports.find((report) => report.id === selectedId)

    return (
        <div className='max-w-content mx-auto px-4 pt-4 pb-40'>
            <div className='mb-8 flex items-center gap-4'>
                <span className='bg-primary text-primary-foreground flex h-14 w-14 items-center justify-center rounded-xl'>
                    <Bug className='h-7 w-7' aria-hidden />
                </span>
                <div>
                    <h1 className='text-foreground text-3xl font-bold'>
                        Reported <span className='text-primary'>Bugs</span>
                    </h1>
                    <p className='text-muted-foreground mt-1 text-sm'>
                        Track the bug reports you submitted and their status
                    </p>
                </div>
            </div>

            {isLoading ? (
                <div className='flex justify-center pt-20'>
                    <Loader2 className='text-primary h-12 w-12 animate-spin' aria-hidden />
                </div>
            ) : reports.length === 0 ? (
                <div className='border-border bg-card flex flex-col items-center gap-4 rounded-xl border py-16 text-center'>
                    <span className='bg-primary-soft text-primary flex h-16 w-16 items-center justify-center rounded-full'>
                        <Bug className='h-7 w-7' aria-hidden />
                    </span>
                    <p className='text-muted-foreground text-sm'>
                        You haven't reported any bugs yet
                    </p>
                    <p className='text-muted-foreground text-xs'>
                        Use the red "Report a bug" button at the bottom-right of any page.
                    </p>
                </div>
            ) : (
                <>
                    <div className='border-border bg-card overflow-hidden rounded-xl border'>
                        <div className='border-border flex items-center justify-between border-b px-4 py-3'>
                            <span className='text-muted-foreground text-sm'>
                                {reports.length} report{reports.length === 1 ? "" : "s"}
                            </span>
                        </div>
                        <div className='border-border divide-border divide-y'>
                            {reports.map((report) => (
                                <button
                                    key={report.id}
                                    type='button'
                                    onClick={() => setSelectedId(report.id)}
                                    className='hover:bg-surface-2 flex w-full items-center gap-4 px-4 py-4 text-left transition-colors duration-[150ms]'
                                >
                                    <div className='min-w-0 flex-1'>
                                        <div className='flex flex-wrap items-center gap-2'>
                                            <p className='text-foreground truncate font-semibold'>
                                                {report.title}
                                            </p>
                                            <BugSeverityBadge severity={report.severity} />
                                        </div>
                                        <p className='text-muted-foreground mt-1 line-clamp-2 text-sm'>
                                            {report.description || "No description provided."}
                                        </p>
                                        <p className='text-muted-foreground mt-1 text-xs'>
                                            {new Date(report.created_at).toLocaleString()}
                                        </p>
                                    </div>
                                    <div className='flex shrink-0 items-center gap-3'>
                                        <BugStatusBadge status={report.status} />
                                        <ChevronRight
                                            className='text-muted-foreground h-4 w-4'
                                            aria-hidden
                                        />
                                    </div>
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className='mt-6 flex justify-center'>
                        <button
                            type='button'
                            onClick={() => navigate("/")}
                            className='border-border bg-card text-foreground hover:border-primary/40 cursor-pointer rounded-md border px-5 py-2.5 text-sm font-medium transition-colors duration-[150ms]'
                        >
                            Back to browsing
                        </button>
                    </div>
                </>
            )}

            {selected && (
                <div
                    className='z-modal fixed inset-0 flex items-center justify-center bg-black/60 p-4'
                    onClick={() => setSelectedId(null)}
                    role='dialog'
                    aria-modal='true'
                    aria-label={selected.title}
                >
                    <div
                        className='border-border bg-card max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border p-6 shadow-xl'
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className='mb-4 flex items-start justify-between gap-4'>
                            <div>
                                <h2 className='text-foreground text-lg font-bold'>
                                    {selected.title}
                                </h2>
                                <div className='mt-2 flex flex-wrap items-center gap-2'>
                                    <BugSeverityBadge severity={selected.severity} />
                                    <BugStatusBadge status={selected.status} />
                                </div>
                            </div>
                            <button
                                type='button'
                                onClick={() => setSelectedId(null)}
                                className='text-muted-foreground hover:bg-surface-2 hover:text-foreground flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors duration-[150ms]'
                                aria-label='Close'
                            >
                                <X className='h-5 w-5' aria-hidden />
                            </button>
                        </div>

                        {selected.screenshot_url && (
                            <div className='border-border mb-4 overflow-hidden rounded-md border'>
                                <img
                                    src={selected.screenshot_url}
                                    alt='Reported screenshot'
                                    className='w-full'
                                />
                            </div>
                        )}

                        <p className='text-foreground text-sm whitespace-pre-wrap'>
                            {selected.description || "No description provided."}
                        </p>

                        <div className='border-border text-muted-foreground mt-4 border-t pt-3 text-xs'>
                            Submitted {new Date(selected.created_at).toLocaleString()}
                            {selected.resolved_at &&
                                ` · Resolved ${new Date(selected.resolved_at).toLocaleString()}`}
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
