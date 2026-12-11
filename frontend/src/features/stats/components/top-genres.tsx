import { Mic2 } from "lucide-react"

import type { GenreStat } from "@/features/stats/types"

export function TopGenres({ genres }: { genres: GenreStat[] }) {
    const maxPlays = Math.max(1, ...genres.map((g) => g.plays))
    return (
        <section className='mt-8'>
            <h2 className='mb-4 text-lg font-bold dark:text-white'>Top Genres</h2>
            {genres.length === 0 ? (
                <p className='text-ink-400 py-10 text-center text-sm'>
                    No genre data yet. Listen to more music to see your genre breakdown.
                </p>
            ) : (
                <ul className='flex flex-wrap gap-2'>
                    {genres.map((genre) => (
                        <li
                            key={genre.name}
                            className='border-ink-200 bg-surface flex items-center gap-2 rounded-xl border px-3 py-2 shadow-sm dark:border-white/10'
                        >
                            <Mic2 className='text-primary size-4' aria-hidden />
                            <span className='text-sm font-medium capitalize dark:text-white'>
                                {genre.name}
                            </span>
                            <div className='bg-ink-100 h-1.5 w-16 overflow-hidden rounded-full dark:bg-white/10'>
                                <div
                                    className='bg-primary h-full rounded-full'
                                    style={{ width: `${(genre.plays / maxPlays) * 100}%` }}
                                />
                            </div>
                            <span className='text-ink-400 text-xs'>{genre.plays}</span>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    )
}
