import { usePlayerStore } from "@/features/player/store"
import { cn } from "@/shared/lib/cn"
import { slugify } from "@/shared/lib/format"
import { motion } from "framer-motion"
import { Loader2, Pause, Play, Repeat, Repeat1, SkipBack, SkipForward, X } from "lucide-react"
import { useNavigate } from "react-router-dom"

function cycleRepeat() {
    const { repeatMode, setRepeatMode } = usePlayerStore.getState()
    setRepeatMode(repeatMode === "none" ? "all" : repeatMode === "all" ? "one" : "none")
}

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
    const navigate = useNavigate()

    if (!currentSong) return null

    return (
        <motion.div
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            className='fixed right-3 bottom-28 left-3 z-100 flex flex-col overflow-hidden rounded-2xl border bg-white/95 p-4 shadow-2xl backdrop-blur-md dark:border-white/10 dark:bg-black/95 md:right-6 md:bottom-24 md:left-auto md:w-80'
        >
            <div className='flex items-start justify-between gap-4'>
                <div
                    onClick={() => navigate("/now-playing")}
                    className='group flex flex-1 cursor-pointer gap-3 overflow-hidden'
                >
                    <div className='relative h-12 w-12 shrink-0 overflow-hidden rounded-lg'>
                        {currentSong.thumbnail ? (
                            <img
                                src={currentSong.thumbnail}
                                alt={currentSong.title}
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
                                <Loader2 className='h-6 w-6 animate-spin text-red-600' />
                            </div>
                        )}
                    </div>
                    <div className='flex-1 overflow-hidden'>
                        <h4 className='truncate text-sm font-semibold transition-colors group-hover:text-red-500 dark:text-white'>
                            {currentSong.title}
                        </h4>
                        <button
                            onClick={(e) => {
                                e.stopPropagation()
                                navigate(`/artists/${slugify(currentSong.uploader)}`)
                            }}
                            className='max-w-full cursor-pointer truncate text-xs text-gray-500 transition-colors hover:text-red-500 dark:text-gray-400'
                            title={`View ${currentSong.uploader}`}
                        >
                            {currentSong.uploader}
                        </button>
                    </div>
                </div>
                <button
                    onClick={stop}
                    className='cursor-pointer rounded-full p-1 text-gray-400 hover:bg-gray-100 dark:hover:bg-white/5'
                >
                    <X className='h-4 w-4' />
                </button>
            </div>

            <div className='mt-4 flex items-center justify-center gap-4'>
                <button
                    onClick={cycleRepeat}
                    className={`cursor-pointer transition-colors ${repeatMode !== "none" ? "text-red-500" : "text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"}`}
                >
                    {repeatMode === "one" ? (
                        <Repeat1 className='h-4 w-4' />
                    ) : (
                        <Repeat className='h-4 w-4' />
                    )}
                </button>

                <button
                    onClick={playPrevious}
                    className='cursor-pointer text-gray-600 hover:text-red-600 dark:text-gray-400 dark:hover:text-red-500'
                >
                    <SkipBack className='h-5 w-5 fill-current' />
                </button>

                <button
                    onClick={togglePlay}
                    disabled={isLoading}
                    className='flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-red-600 text-white transition-transform hover:bg-red-700 active:scale-90 disabled:opacity-50'
                >
                    {isLoading ? (
                        <Loader2 className='h-5 w-5 animate-spin' />
                    ) : isPlaying ? (
                        <Pause className='h-5 w-5 fill-current' />
                    ) : (
                        <Play className='h-5 w-5 translate-x-0.5 fill-current' />
                    )}
                </button>

                <button
                    onClick={playNext}
                    className='cursor-pointer text-gray-600 hover:text-red-600 dark:text-gray-400 dark:hover:text-red-500'
                >
                    <SkipForward className='h-5 w-5 fill-current' />
                </button>
            </div>

            <div className='mt-4 flex flex-col gap-1'>
                <input
                    type='range'
                    min={0}
                    max={duration || 100}
                    value={progress}
                    onChange={(e) => onSeek(parseFloat(e.target.value))}
                    className='h-1 w-full cursor-pointer appearance-none rounded-full bg-gray-200 accent-red-600 dark:bg-white/10'
                />
                <div className='mt-2 flex justify-between text-[10px] font-medium text-gray-500'>
                    <span>
                        {Math.floor(progress / 60)}:
                        {Math.floor(progress % 60)
                            .toString()
                            .padStart(2, "0")}
                    </span>
                    <span>
                        {Math.floor(duration / 60)}:
                        {Math.floor(duration % 60)
                            .toString()
                            .padStart(2, "0")}
                    </span>
                </div>
            </div>
        </motion.div>
    )
}
