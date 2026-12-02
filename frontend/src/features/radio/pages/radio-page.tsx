import { GenreBrowser } from "@/features/radio/components/genre-browser"
import { LibrarySeeds } from "@/features/radio/components/library-seeds"
import { MoodGrid } from "@/features/radio/components/mood-grid"
import { StationSection } from "@/features/radio/components/station-section"
import { useGenrePicker } from "@/features/radio/hooks/use-genre-picker"
import { useRadioStation } from "@/features/radio/hooks/use-radio-station"
import {
    useRadioGenres,
    useRadioMoods,
    useRadioSeeds,
} from "@/features/radio/hooks/use-recommendations"
import { useTitle } from "@/shared/hooks/use-title"
import { QueryState } from "@/shared/ui/query-state"
import { Spinner } from "@/shared/ui/spinner"
import { useMemo } from "react"

export default function RadioPage() {
    useTitle("Radio")
    const moodsQuery = useRadioMoods()
    const genresQuery = useRadioGenres()
    const { data: seeds } = useRadioSeeds()
    const radio = useRadioStation()
    const genreNames = useMemo(
        () => (genresQuery.data ?? []).map((genre) => genre.name),
        [genresQuery.data],
    )
    const picker = useGenrePicker(genreNames)

    return (
        <div className='mx-auto w-full max-w-none px-4 pt-4 pb-page-end'>
            <div className='mb-8 flex items-center gap-3'>
                <span aria-hidden='true' className='h-9 w-1 shrink-0 rounded-full bg-primary' />
                <div>
                    <h1 className='text-3xl font-bold tracking-tight dark:text-white'>
                        Melora <span className='text-primary'>Radio</span>
                    </h1>
                    <p className='mt-1 text-sm text-fg-muted'>
                        Pick a mood, a genre (or a few), or a seed from your library to start a
                        station
                    </p>
                </div>
            </div>

            <QueryState
                query={moodsQuery}
                loading={
                    <div className='flex justify-center py-20'>
                        <Spinner size='xl' className='h-10 w-10 text-primary-hover' />
                    </div>
                }
            >
                <MoodGrid moods={moodsQuery.data ?? []} radio={radio} />
                <GenreBrowser
                    query={genresQuery}
                    genreCount={genreNames.length}
                    picker={picker}
                    radio={radio}
                />
                <LibrarySeeds seeds={seeds} radio={radio} />
                <StationSection radio={radio} />
            </QueryState>
        </div>
    )
}
