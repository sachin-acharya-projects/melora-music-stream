import type { GenreStat } from "@/features/stats/types"
import { Mic2 } from "lucide-react"

export function TopGenres({ genres }: { genres: GenreStat[] }) {
    const maxPlays = Math.max(1, ...genres.map((g) => g.plays))
    return (
        <section className='mt-8'>
            <h2 className='mb-4 text-lg font-bold dark:text-white'>Top Genres</h2>
            {genres.length === 0 ? (
                <p className='py-10 text-center text-sm text-ink-400'>
                    No genre data yet. Listen to more music to see your genre breakdown.
                </p>
            ) : (
                <ul className='flex flex-wrap gap-2'>
                    {genres.map((genre) => (
                        <li
                            key={genre.name}
                            className='flex items-center gap-2 rounded-xl border border-ink-200 bg-surface px-3 py-2 shadow-sm dark:border-white/10'
                        >
                            <Mic2 className='h-4 w-4 text-primary' aria-hidden />
                            <span className='text-sm font-medium capitalize dark:text-white'>
                                {genre.name}
                            </span>
                            <div className='h-1.5 w-16 overflow-hidden rounded-full bg-ink-100 dark:bg-white/10'>
                                <div
                                    className='h-full rounded-full bg-primary'
                                    style={{ width: `${(genre.plays / maxPlays) * 100}%` }}
                                />
                            </div>
                            <span className='text-xs text-ink-400'>{genre.plays}</span>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    )
}
