import { VolumeControl } from "@/features/player/components/now-playing/volume-control"
import { cycleRepeatMode } from "@/features/player/lib/player-actions"
import { usePlayerStore } from "@/features/player/store"
import { cn } from "@/shared/lib/cn"
import { Pause, Play, Repeat, Repeat1, Shuffle, SkipBack, SkipForward } from "lucide-react"

const TOGGLE =
    "cursor-pointer rounded-full p-2 transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
const TOGGLE_ON = "bg-primary-soft text-primary-hover dark:bg-primary/10"
const TOGGLE_OFF = "text-ink-400 hover:bg-ink-100 dark:hover:bg-white/5"
const SKIP =
    "cursor-pointer rounded-full text-ink-600 hover:text-primary-hover focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none dark:text-ink-400 dark:hover:text-primary"

export function PlaybackControls() {
    const isPlaying = usePlayerStore((s) => s.isPlaying)
    const shuffle = usePlayerStore((s) => s.shuffle)
    const repeatMode = usePlayerStore((s) => s.repeatMode)
    const togglePlay = usePlayerStore((s) => s.togglePlay)
    const toggleShuffle = usePlayerStore((s) => s.toggleShuffle)
    const playNext = usePlayerStore((s) => s.playNext)
    const playPrevious = usePlayerStore((s) => s.playPrevious)

    return (
        <div className='flex items-center'>
            <div className='flex flex-1 items-center gap-2'>
                <button
                    type='button'
                    onClick={toggleShuffle}
                    aria-pressed={shuffle}
                    aria-label='Shuffle'
                    className={cn(TOGGLE, shuffle ? TOGGLE_ON : TOGGLE_OFF)}
                    title='Shuffle'
                >
                    <Shuffle className='h-6 w-6' />
                </button>

                <button
                    type='button'
                    onClick={cycleRepeatMode}
                    aria-label={`Repeat: ${repeatMode}`}
                    className={cn(TOGGLE, repeatMode !== "none" ? TOGGLE_ON : TOGGLE_OFF)}
                    title='Repeat'
                >
                    {repeatMode === "one" ? (
                        <Repeat1 className='h-6 w-6' />
                    ) : (
                        <Repeat className='h-6 w-6' />
                    )}
                </button>
            </div>

            <div className='flex flex-2 items-center justify-center gap-3'>
                <button type='button' onClick={playPrevious} aria-label='Previous' className={SKIP}>
                    <SkipBack className='h-8 w-8 fill-current' />
                </button>

                <button
                    type='button'
                    onClick={togglePlay}
                    aria-label={isPlaying ? "Pause" : "Play"}
                    className='bg-primary-hover shadow-primary-hover/20 focus-visible:ring-ring flex h-20 w-20 cursor-pointer items-center justify-center rounded-full text-white shadow-xl transition-transform hover:scale-105 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none active:scale-95'
                >
                    {isPlaying ? (
                        <Pause className='h-10 w-10 fill-current' />
                    ) : (
                        <Play className='h-10 w-10 translate-x-1 fill-current' />
                    )}
                </button>

                <button type='button' onClick={playNext} aria-label='Next' className={SKIP}>
                    <SkipForward className='h-8 w-8 fill-current' />
                </button>
            </div>

            <VolumeControl />
        </div>
    )
}
