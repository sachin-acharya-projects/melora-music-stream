import { cycleRepeatMode } from "@/features/player/lib/player-actions"
import { usePlayerStore } from "@/features/player/store"
import { cn } from "@/shared/lib/cn"
import { formatDuration, slugify } from "@/shared/lib/format"
import { Spinner } from "@/shared/ui/spinner"
import { motion } from "framer-motion"
import { Pause, Play, Repeat, Repeat1, SkipBack, SkipForward, X } from "lucide-react"
import { Link } from "react-router-dom"

const RING = "focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
const SKIP = cn(
    "cursor-pointer rounded-full text-gray-600 hover:text-primary-hover dark:text-gray-400 dark:hover:text-primary",
    RING,
)

export function MiniPlayer({
    isLoading,
    onSeek,
}: {
    isLoading: boolean
    onSeek: (time: number) => void
}) {
    const currentSong = usePlayerStore((s) => s.currentSong)
    const isPlaying = usePlayerStore((s) => s.isPlaying)
    const repeatMode = usePlayerStore((s) => s.repeatMode)
    const progress = usePlayerStore((s) => s.progress)
    const duration = usePlayerStore((s) => s.duration)
    const togglePlay = usePlayerStore((s) => s.togglePlay)
    const playPrevious = usePlayerStore((s) => s.playPrevious)
    const playNext = usePlayerStore((s) => s.playNext)
    const stop = usePlayerStore((s) => s.stop)

    if (!currentSong) return null

    return (
        <motion.section
            aria-label='Player'
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            className='fixed right-3 bottom-mini-player-offset left-3 z-mini-player flex flex-col overflow-hidden rounded-2xl border bg-white/95 p-4 shadow-2xl backdrop-blur-md md:right-6 md:bottom-mini-player-offset-md md:left-auto md:w-80 dark:border-white/10 dark:bg-black/95'
        >
            <div className='flex items-start justify-between gap-4'>
                <div className='group relative flex flex-1 gap-3 overflow-hidden'>
                    <div className='relative h-12 w-12 shrink-0 overflow-hidden rounded-lg'>
                        {currentSong.thumbnail ? (
                            <img
                                src={currentSong.thumbnail}
                                alt=''
                                referrerPolicy='no-referrer'
                                className={cn(
                                    "h-full w-full object-cover transition-all group-hover:scale-105",
                                    isLoading ? "opacity-40" : "opacity-100",
                                )}
                            />
                        ) : (
                            <div className='flex h-full w-full items-center justify-center bg-gradient-to-br from-red-500/20 via-purple-500/20 to-blue-500/20' />
                        )}
                        {isLoading && (
                            <div className='absolute inset-0 flex items-center justify-center'>
                                <Spinner className='text-primary-hover' />
                            </div>
                        )}
                    </div>
                    <div className='flex-1 overflow-hidden'>
                        {/* Stretched link: the whole artwork/title area opens Now Playing. */}
                        <Link
                            to='/now-playing'
                            className='block truncate text-sm font-semibold transition-colors group-hover:text-primary after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:rounded-lg focus-visible:after:ring-2 focus-visible:after:ring-ring dark:text-white'
                            title='Open Now Playing'
                        >
                            {currentSong.title}
                        </Link>
                        <Link
                            to={`/artists/${slugify(currentSong.uploader)}`}
                            className={cn(
                                "relative z-10 block max-w-full truncate text-xs text-gray-500 transition-colors hover:text-primary dark:text-gray-400",
                                RING,
                            )}
                            title={`View ${currentSong.uploader}`}
                        >
                            {currentSong.uploader}
                        </Link>
                    </div>
                </div>
                <button
                    type='button'
                    onClick={stop}
                    aria-label='Close player'
                    className={cn(
                        "cursor-pointer rounded-full p-1 text-gray-400 hover:bg-gray-100 dark:hover:bg-white/5",
                        RING,
                    )}
                >
                    <X className='h-4 w-4' />
                </button>
            </div>

            <div className='mt-4 flex items-center justify-center gap-4'>
                <button
                    type='button'
                    onClick={cycleRepeatMode}
                    aria-label={`Repeat: ${repeatMode}`}
                    className={cn(
                        "cursor-pointer rounded-full transition-colors",
                        RING,
                        repeatMode !== "none"
                            ? "text-primary"
                            : "text-gray-400 hover:text-gray-600 dark:hover:text-gray-200",
                    )}
                >
                    {repeatMode === "one" ? <Repeat1 className='h-4 w-4' /> : <Repeat className='h-4 w-4' />}
                </button>

                <button type='button' onClick={playPrevious} aria-label='Previous' className={SKIP}>
                    <SkipBack className='h-5 w-5 fill-current' />
                </button>

                <button
                    type='button'
                    onClick={togglePlay}
                    disabled={isLoading}
                    aria-label={isPlaying ? "Pause" : "Play"}
                    className={cn(
                        "flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-primary-hover text-white transition-transform hover:bg-primary-active active:scale-90 disabled:opacity-50",
                        RING,
                    )}
                >
                    {isLoading ? (
                        <Spinner size='sm' className='h-5 w-5 text-white' />
                    ) : isPlaying ? (
                        <Pause className='h-5 w-5 fill-current' />
                    ) : (
                        <Play className='h-5 w-5 translate-x-0.5 fill-current' />
                    )}
                </button>

                <button type='button' onClick={playNext} aria-label='Next' className={SKIP}>
                    <SkipForward className='h-5 w-5 fill-current' />
                </button>
            </div>

            <div className='mt-4 flex flex-col gap-1'>
                <input
                    type='range'
                    min={0}
                    max={duration || 100}
                    value={progress}
                    aria-label='Seek'
                    aria-valuetext={`${formatDuration(progress)} of ${formatDuration(duration)}`}
                    onChange={(e) => onSeek(parseFloat(e.target.value))}
                    className='h-1 w-full cursor-pointer appearance-none rounded-full bg-gray-200 accent-red-600 dark:bg-white/10'
                />
                <div className='mt-2 flex justify-between text-[10px] font-medium text-gray-500'>
                    <span>{formatDuration(progress)}</span>
                    <span>{formatDuration(duration)}</span>
                </div>
            </div>
        </motion.section>
    )
}
