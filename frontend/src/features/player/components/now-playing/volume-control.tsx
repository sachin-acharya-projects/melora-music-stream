import { usePlayerStore } from "@/features/player/store"
import { Volume1, Volume2, VolumeX } from "lucide-react"
import { useEffect, useRef } from "react"

export function VolumeControl() {
    const volume = usePlayerStore((s) => s.volume)
    const setVolume = usePlayerStore((s) => s.setVolume)
    // Last non-zero volume, so the button can toggle mute.
    const lastVolumeRef = useRef(1)

    useEffect(() => {
        if (volume > 0) lastVolumeRef.current = volume
    }, [volume])

    const toggleMute = () => setVolume(volume === 0 ? lastVolumeRef.current || 0.5 : 0)
    const label = volume === 0 ? "Unmute" : "Mute"

    return (
        <div className='group flex flex-1 items-center justify-end'>
            <button
                type='button'
                onClick={toggleMute}
                className='text-ink-400 hover:bg-ink-100 focus-visible:ring-ring cursor-pointer rounded-full p-2 transition-colors focus-visible:ring-2 focus-visible:outline-none dark:hover:bg-white/5'
                title={label}
                aria-label={label}
            >
                {volume === 0 ? (
                    <VolumeX className='h-6 w-6' />
                ) : volume < 0.5 ? (
                    <Volume1 className='h-6 w-6' />
                ) : (
                    <Volume2 className='h-6 w-6' />
                )}
            </button>
            <div className='flex h-5 w-0 items-center overflow-hidden transition-all duration-300 group-focus-within:ml-1 group-focus-within:w-28 group-hover:ml-1 group-hover:w-28 max-md:ml-1 max-md:w-28'>
                <input
                    type='range'
                    min='0'
                    max='1'
                    step='0.01'
                    value={volume}
                    aria-label='Volume'
                    onChange={(e) => setVolume(parseFloat(e.target.value))}
                    className='bg-ink-200 accent-primary-hover h-1 w-24 cursor-pointer appearance-none rounded-full dark:bg-white/10'
                />
            </div>
        </div>
    )
}
