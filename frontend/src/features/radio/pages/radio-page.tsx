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
        <div className='pb-page-end mx-auto w-full max-w-none px-4 pt-4'>
            <div className='mb-8 flex items-center gap-3'>
                <span aria-hidden='true' className='bg-primary h-9 w-1 shrink-0 rounded-full' />
                <div>
                    <h1 className='text-3xl font-bold tracking-tight dark:text-white'>
                        Melora <span className='text-primary'>Radio</span>
                    </h1>
                    <p className='text-fg-muted mt-1 text-sm'>
                        Pick a mood, a genre (or a few), or a seed from your library to start a
                        station
                    </p>
                </div>
            </div>

            <QueryState
                query={moodsQuery}
                loading={
                    <div className='flex justify-center py-20'>
                        <Spinner size='xl' className='text-primary-hover h-10 w-10' />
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
