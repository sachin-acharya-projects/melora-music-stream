import type { FailedNetworkRequest } from "@/features/admin/lib/failed-request"
import { cn } from "@/shared/lib/cn"

const PRE =
    "max-h-24 overflow-auto rounded-lg bg-black/[0.04] px-2 py-1.5 font-mono text-[11px] break-all whitespace-pre-wrap text-ink-600 dark:bg-white/5 dark:text-ink-300"

export function FailedRequestCard({ request }: { request: FailedNetworkRequest }) {
    return (
        <li className='border-ink-200 overflow-hidden rounded-xl border dark:border-white/10'>
            <div className='border-ink-100 flex flex-wrap items-center gap-2 border-b bg-black/3 px-3 py-2 dark:border-white/5 dark:bg-white/5'>
                <span className='bg-ink-800 rounded-sm px-1.5 py-0.5 font-mono text-[11px] font-semibold text-white'>
                    {request.method}
                </span>
                <span className='text-ink-700 dark:text-ink-300 min-w-0 flex-1 truncate font-mono text-xs'>
                    {request.url}
                </span>
                <span
                    className={cn(
                        "rounded-sm px-1.5 py-0.5 font-mono text-[11px] font-semibold",
                        request.status
                            ? "bg-brand-100 text-primary-active dark:bg-brand-950 dark:text-brand-300"
                            : "bg-ink-100 text-ink-600 dark:text-ink-300 dark:bg-white/10",
                    )}
                >
                    {request.status ?? "network"}
                </span>
            </div>
            <div className='space-y-1 px-3 py-2'>
                <p className='text-ink-400 dark:text-ink-500 text-[11px]'>
                    {request.message}
                    {request.duration_ms != null && ` · ${request.duration_ms}ms`}
                    {` · ${new Date(request.timestamp).toLocaleString()}`}
                </p>
                {request.request_payload && (
                    <pre className={PRE}>
                        <span className='font-semibold'>Request:</span> {request.request_payload}
                    </pre>
                )}
                {request.response && (
                    <pre className={PRE}>
                        <span className='font-semibold'>Response:</span> {request.response}
                    </pre>
                )}
            </div>
        </li>
    )
}
