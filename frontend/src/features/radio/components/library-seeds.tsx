import type { RadioSeedResponse } from "@/features/radio/api"
import { SeedChip } from "@/features/radio/components/seed-chip"
import type { RadioStationController } from "@/features/radio/hooks/use-radio-station"

export function LibrarySeeds({
    seeds,
    radio,
}: {
    seeds: RadioSeedResponse | undefined
    radio: RadioStationController
}) {
    const genres = seeds?.genres ?? []
    const artists = seeds?.top_artists ?? []
    return (
        <section className='mb-10'>
            <h2 className='mb-4 text-lg font-bold dark:text-white'>Start from your library</h2>
            <div className='flex flex-col gap-5'>
                {genres.length > 0 && (
                    <div className='flex flex-wrap items-center gap-2'>
                        <span className='text-fg-muted text-xs font-medium'>Genres</span>
                        {genres.map((genre) => (
                            <SeedChip
                                key={genre}
                                loading={radio.isGenerating("genre", genre)}
                                onClick={() => void radio.start("genre", genre)}
                            >
                                {genre}
                            </SeedChip>
                        ))}
                    </div>
                )}
                {artists.length > 0 && (
                    <div className='flex flex-wrap items-center gap-2'>
                        <span className='text-fg-muted text-xs font-medium'>Top artists</span>
                        {artists.map((artist) => (
                            <SeedChip
                                key={artist.name}
                                loading={radio.isGenerating("artist", artist.name)}
                                onClick={() => void radio.start("artist", artist.name)}
                            >
                                {artist.name}
                            </SeedChip>
                        ))}
                    </div>
                )}
                {genres.length === 0 && artists.length === 0 && (
                    <p className='text-fg-muted text-sm'>
                        Add favorite genres in your profile or play a few songs to get personal
                        seeds.
                    </p>
                )}
            </div>
        </section>
    )
}
