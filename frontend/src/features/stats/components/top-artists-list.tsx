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
                <p className='py-10 text-center text-sm text-ink-400'>No data yet.</p>
            ) : (
                <div className='flex max-h-[560px] flex-col gap-2 overflow-y-auto rounded-2xl border border-ink-200 bg-surface p-4 shadow-sm dark:border-white/10'>
                    {artists.map((artist, index) => (
                        <button
                            type='button'
                            key={artist.name}
                            onClick={() => navigate(`/artists/${slugify(artist.name)}`)}
                            className='flex cursor-pointer items-center gap-3 rounded-xl px-2 py-2 text-left transition-colors hover:bg-black/5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none dark:hover:bg-white/5'
                        >
                            <span className='w-5 text-sm font-bold text-ink-400'>{index + 1}</span>
                            <div className='flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-brand-400 to-brand-600 text-sm font-bold text-white'>
                                {artist.name.charAt(0).toUpperCase()}
                            </div>
                            <div className='min-w-0 flex-1'>
                                <div className='flex items-center justify-between gap-2'>
                                    <p className='truncate text-sm font-semibold dark:text-white'>
                                        {artist.name}
                                    </p>
                                    <p className='shrink-0 text-xs text-ink-400'>
                                        {artist.plays} {artist.plays === 1 ? "play" : "plays"}
                                    </p>
                                </div>
                                <div className='mt-1.5 h-1.5 overflow-hidden rounded-full bg-ink-100 dark:bg-white/10'>
                                    <div
                                        className='h-full rounded-full bg-primary'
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
