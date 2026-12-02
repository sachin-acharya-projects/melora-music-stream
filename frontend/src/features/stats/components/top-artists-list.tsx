import type { TopArtistStat } from "@/features/stats/types"
import { slugify } from "@/shared/lib/format"
import { useNavigate } from "react-router-dom"

export function TopArtistsList({ artists }: { artists: TopArtistStat[] }) {
    const navigate = useNavigate()
    const maxPlays = Math.max(1, ...artists.map((a) => a.plays))

    return (
        <section>
            <h2 className='mb-4 text-lg font-bold dark:text-white'>Top Artists</h2>
            {artists.length === 0 ? (
                <p className='text-ink-400 py-10 text-center text-sm'>No data yet.</p>
            ) : (
                <div className='border-ink-200 bg-surface flex max-h-[560px] flex-col gap-2 overflow-y-auto rounded-2xl border p-4 shadow-sm dark:border-white/10'>
                    {artists.map((artist, index) => (
                        <button
                            type='button'
                            key={artist.name}
                            onClick={() => navigate(`/artists/${slugify(artist.name)}`)}
                            className='focus-visible:ring-ring flex cursor-pointer items-center gap-3 rounded-xl px-2 py-2 text-left transition-colors hover:bg-black/5 focus-visible:ring-2 focus-visible:outline-none dark:hover:bg-white/5'
                        >
                            <span className='text-ink-400 w-5 text-sm font-bold'>{index + 1}</span>
                            <div className='from-brand-400 to-brand-600 flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br text-sm font-bold text-white'>
                                {artist.name.charAt(0).toUpperCase()}
                            </div>
                            <div className='min-w-0 flex-1'>
                                <div className='flex items-center justify-between gap-2'>
                                    <p className='truncate text-sm font-semibold dark:text-white'>
                                        {artist.name}
                                    </p>
                                    <p className='text-ink-400 shrink-0 text-xs'>
                                        {artist.plays} {artist.plays === 1 ? "play" : "plays"}
                                    </p>
                                </div>
                                <div className='bg-ink-100 mt-1.5 h-1.5 overflow-hidden rounded-full dark:bg-white/10'>
                                    <div
                                        className='bg-primary h-full rounded-full'
                                        style={{ width: `${(artist.plays / maxPlays) * 100}%` }}
                                    />
                                </div>
                            </div>
                        </button>
                    ))}
                </div>
            )}
        </section>
    )
}
