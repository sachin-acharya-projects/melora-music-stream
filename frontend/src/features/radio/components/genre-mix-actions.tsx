import type { GenrePicker } from "@/features/radio/hooks/use-genre-picker"
import type { RadioStationController } from "@/features/radio/hooks/use-radio-station"
import { Loader2, Play, X } from "lucide-react"

export function GenreMixActions({
    picker,
    radio,
}: {
    picker: GenrePicker
    radio: RadioStationController
}) {
    const mix = picker.selected.join(",")
    const generating = radio.isGenerating("genre", mix)
    return (
        <div className='flex items-center gap-2'>
            <button
                type='button'
                onClick={() => picker.setSelected([])}
                className='bg-surface hover:border-brand-200 flex h-9 cursor-pointer items-center gap-1 rounded-xl border px-3 text-sm font-medium transition-all dark:border-white/10 dark:text-white'
                title='Clear selection'
            >
                <X className='h-4 w-4' />
                Clear
            </button>
            <button
                type='button'
                onClick={() => void radio.start("genre", mix)}
                disabled={generating}
                className='bg-primary-hover hover:bg-primary-active flex h-9 cursor-pointer items-center gap-2 rounded-xl px-4 text-sm font-semibold text-white transition-all active:scale-95 disabled:cursor-wait disabled:opacity-60'
            >
                {generating ? (
                    <Loader2 className='h-4 w-4 animate-spin' />
                ) : (
                    <Play className='h-4 w-4 fill-current' />
                )}
                Start mix ({picker.selected.length})
            </button>
        </div>
    )
}
