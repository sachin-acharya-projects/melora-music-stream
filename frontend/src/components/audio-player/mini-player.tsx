import { type PlaylistItem } from "@/hooks/usePlayer"
import { cn, slugify } from "@/lib/utils"
import { motion } from "framer-motion"
import { Loader2, Pause, Play, Repeat, Repeat1, SkipBack, SkipForward, X } from "lucide-react"
import { useNavigate } from "react-router-dom"

export function MiniPlayer({
    currentSong,
    isPlaying,
    isLoading,
    repeatMode,
    progress,
    duration,
    onTogglePlay,
    onPrevious,
    onNext,
    onCycleRepeat,
    onSeek,
    onClose,
}: {
    currentSong: PlaylistItem
    isPlaying: boolean
    isLoading: boolean
    repeatMode: "none" | "one" | "all"
    progress: number
    duration: number
    onTogglePlay: () => void
    onPrevious: () => void
    onNext: () => void
    onCycleRepeat: () => void
    onSeek: (time: number) => void
    onClose: () => void
}) {
    const navigate = useNavigate()

    return (
        <motion.div
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            className='bg-card border-border text-foreground z-player fixed right-3 bottom-28 left-3 flex flex-col overflow-hidden rounded-xl border p-4 shadow-lg backdrop-blur-md md:right-6 md:bottom-24 md:left-auto md:w-80'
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
                            <div className='bg-primary-soft flex h-full w-full items-center justify-center' />
                        )}
                        {isLoading && (
                            <div className='absolute inset-0 flex items-center justify-center'>
                                <Loader2
                                    className='text-primary h-6 w-6 animate-spin'
                                    aria-hidden
                                />
                            </div>
                        )}
                    </div>
                    <div className='flex-1 overflow-hidden'>
                        <h4 className='group-hover:text-primary truncate text-sm font-semibold transition-colors duration-[150ms]'>
                            {currentSong.title}
                        </h4>
                        <button
                            onClick={(e) => {
                                e.stopPropagation()
                                navigate(`/artists/${slugify(currentSong.uploader)}`)
                            }}
                            className='text-muted-foreground hover:text-primary max-w-full cursor-pointer truncate text-xs transition-colors duration-[150ms]'
                            aria-label={`View ${currentSong.uploader}`}
                        >
                            {currentSong.uploader}
                        </button>
                    </div>
                </div>
                <button
                    onClick={onClose}
                    aria-label='Close mini player'
                    className='text-muted-foreground hover:bg-surface-2 hover:text-foreground cursor-pointer rounded-full p-1 transition-colors duration-[150ms]'
                >
                    <X className='h-4 w-4' aria-hidden />
                </button>
            </div>

            <div className='mt-4 flex items-center justify-center gap-4'>
                <button
                    onClick={onCycleRepeat}
                    aria-label='Cycle repeat mode'
                    className={`cursor-pointer transition-colors duration-[150ms] ${
                        repeatMode !== "none"
                            ? "text-primary"
                            : "text-muted-foreground hover:text-foreground"
                    }`}
                >
                    {repeatMode === "one" ? (
                        <Repeat1 className='h-4 w-4' aria-hidden />
                    ) : (
                        <Repeat className='h-4 w-4' aria-hidden />
                    )}
                </button>

                <button
                    onClick={onPrevious}
                    aria-label='Previous track'
                    className='text-foreground hover:text-primary cursor-pointer transition-colors duration-[150ms]'
                >
                    <SkipBack className='h-5 w-5 fill-current' aria-hidden />
                </button>

                <button
                    onClick={onTogglePlay}
                    disabled={isLoading}
                    aria-label={isPlaying ? "Pause" : "Play"}
                    className='bg-primary text-primary-foreground hover:bg-primary-hover flex h-10 w-10 cursor-pointer items-center justify-center rounded-full transition-colors duration-[150ms] active:scale-95 disabled:opacity-50'
                >
                    {isLoading ? (
                        <Loader2 className='h-5 w-5 animate-spin' aria-hidden />
                    ) : isPlaying ? (
                        <Pause className='h-5 w-5 fill-current' aria-hidden />
                    ) : (
                        <Play className='h-5 w-5 translate-x-0.5 fill-current' aria-hidden />
                    )}
                </button>

                <button
                    onClick={onNext}
                    aria-label='Next track'
                    className='text-foreground hover:text-primary cursor-pointer transition-colors duration-[150ms]'
                >
                    <SkipForward className='h-5 w-5 fill-current' aria-hidden />
                </button>
            </div>

            <div className='mt-4 flex flex-col gap-1'>
                <input
                    type='range'
                    min={0}
                    max={duration || 100}
                    value={progress}
                    onChange={(e) => onSeek(parseFloat(e.target.value))}
                    aria-label='Seek'
                    className='bg-surface-3 accent-primary h-1 w-full cursor-pointer appearance-none rounded-full'
                />
                <div className='text-muted-foreground mt-2 flex justify-between text-[10px] font-medium'>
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
