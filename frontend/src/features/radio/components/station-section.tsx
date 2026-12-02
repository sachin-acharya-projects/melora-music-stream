import type { RadioStationController } from "@/features/radio/hooks/use-radio-station"
import { SongSection } from "@/shared/ui/song-section"
import { Shuffle } from "lucide-react"

export function StationSection({ radio }: { radio: RadioStationController }) {
    const { station } = radio
    if (!station) return null
    return (
        <section>
            <div className='mb-4 flex flex-wrap items-center justify-between gap-3'>
                <h2 className='text-lg font-bold capitalize dark:text-white'>
                    {station.seed_type} · {station.seed_value}
                </h2>
                <button
                    type='button'
                    onClick={radio.shuffleStation}
                    className='flex h-10 cursor-pointer items-center gap-2 rounded-xl bg-primary-hover px-4 text-sm font-semibold text-white transition-all hover:bg-primary-active active:scale-95'
                >
                    <Shuffle className='h-4 w-4' />
                    Shuffle station
                </button>
            </div>
            <SongSection title='Now on air' songs={station.songs} onPlay={radio.playFromStation} />
        </section>
    )
}
