import type { RadioMood } from "@/features/radio/api"
import type { RadioStationController } from "@/features/radio/hooks/use-radio-station"
import { Loader2, Radio as RadioIcon } from "lucide-react"

export function MoodGrid({ moods, radio }: { moods: RadioMood[]; radio: RadioStationController }) {
    return (
        <section className='mb-10'>
            <h2 className='mb-4 text-lg font-bold dark:text-white'>Moods</h2>
            <div className='grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4'>
                {moods.map((mood) => {
                    const active = radio.isGenerating("mood", mood.id)
                    return (
                        <button
                            key={mood.id}
                            type='button'
                            disabled={active}
                            onClick={() => void radio.start("mood", mood.id)}
                            className='group border-ink-200 bg-surface hover:border-brand-300 dark:hover:border-brand-800 flex cursor-pointer flex-col items-start gap-2 rounded-xl border p-5 text-left transition-all hover:-translate-y-1 hover:shadow-md disabled:cursor-wait disabled:opacity-60 dark:border-white/10'
                        >
                            <span className='bg-primary-hover group-hover:bg-primary-active flex h-10 w-10 items-center justify-center rounded-full text-white transition-colors'>
                                {active ? (
                                    <Loader2 className='h-5 w-5 animate-spin' />
                                ) : (
                                    <RadioIcon className='h-5 w-5' />
                                )}
                            </span>
                            <span className='text-sm font-semibold dark:text-white'>
                                {mood.label}
                            </span>
                            <span className='text-fg-muted line-clamp-2 text-xs'>
                                {mood.genres.join(" · ")}
                            </span>
                        </button>
                    )
                })}
            </div>
        </section>
    )
}
