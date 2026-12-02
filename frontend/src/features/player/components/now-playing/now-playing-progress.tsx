import { useScrubber } from "@/features/player/hooks/use-scrubber"
import { seekBy } from "@/features/player/lib/player-actions"
import { usePlayerStore } from "@/features/player/store"
import { formatDuration } from "@/shared/lib/format"
import { RotateCcw, RotateCw } from "lucide-react"
import type { KeyboardEvent } from "react"

const SKIP_SECONDS = 15
const SKIP_BUTTON =
    "cursor-pointer rounded-full p-2 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none dark:hover:bg-white/5 dark:hover:text-gray-200"

export function NowPlayingProgress() {
    const progress = usePlayerStore((s) => s.progress)
    const duration = usePlayerStore((s) => s.duration)
    const { scrubRef, previewTime, handlers } = useScrubber()
    const progressRatio = duration > 0 ? progress / duration : 0

    const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
            // Handled here so the global shortcut handler doesn't seek twice.
            e.preventDefault()
            e.stopPropagation()
            seekBy(e.key === "ArrowLeft" ? -5 : 5)
        }
    }

    return (
        <div className='flex flex-col gap-4'>
            <div className='flex items-center gap-3'>
                <button
                    type='button'
                    onClick={() => seekBy(-SKIP_SECONDS)}
                    className={SKIP_BUTTON}
                    title='Back 15 seconds'
                    aria-label='Back 15 seconds'
                >
                    <RotateCcw className='h-5 w-5' />
                </button>

                <div
                    ref={scrubRef}
                    role='slider'
                    tabIndex={0}
                    aria-label='Seek'
                    aria-valuemin={0}
                    aria-valuemax={Math.round(duration)}
                    aria-valuenow={Math.round(progress)}
                    aria-valuetext={`${formatDuration(progress)} of ${formatDuration(duration)}`}
                    onKeyDown={onKeyDown}
                    className='group/scrub relative h-6 flex-1 cursor-pointer touch-none rounded-full focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none'
                    {...handlers}
                >
                    <div className='absolute top-1/2 h-2 w-full -translate-y-1/2 overflow-hidden rounded-full bg-gray-200 dark:bg-white/10'>
                        <div
                            className='h-full rounded-full bg-primary-hover'
                            style={{ width: `${progressRatio * 100}%` }}
                        />
                    </div>
                    <div
                        className='absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary-hover shadow-md transition-transform group-hover/scrub:scale-125'
                        style={{ left: `${progressRatio * 100}%` }}
                    />
                    {previewTime !== null && (
                        <div
                            className='pointer-events-none absolute -top-8 z-10 -translate-x-1/2 rounded-md bg-gray-900 px-2 py-1 text-xs font-medium text-white shadow-lg dark:bg-white dark:text-gray-900'
                            style={{
                                left: `${((previewTime / (duration || 1)) * 100).toFixed(2)}%`,
                            }}
                        >
                            {formatDuration(previewTime)}
                        </div>
                    )}
                </div>

                <button
                    type='button'
                    onClick={() => seekBy(SKIP_SECONDS)}
                    className={SKIP_BUTTON}
                    title='Forward 15 seconds'
                    aria-label='Forward 15 seconds'
                >
                    <RotateCw className='h-5 w-5' />
                </button>
            </div>

            <div className='flex justify-between text-sm font-medium text-gray-500'>
                <span>{formatDuration(progress)}</span>
                <span>{formatDuration(duration)}</span>
            </div>
        </div>
    )
}
