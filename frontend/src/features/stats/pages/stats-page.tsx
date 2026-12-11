import { RefreshCw } from "lucide-react"

import { usePlayerStore } from "@/features/player"
import { ListeningChart } from "@/features/stats/components/listening-chart"
import { StatsSummary } from "@/features/stats/components/stats-summary"
import { TopArtistsList } from "@/features/stats/components/top-artists-list"
import { TopGenres } from "@/features/stats/components/top-genres"
import { TopSongsList } from "@/features/stats/components/top-songs-list"
import { useRecalculateStats, useStats } from "@/features/stats/hooks/use-stats"
import type { StatsData } from "@/features/stats/types"
import { useTitle } from "@/shared/hooks/use-title"
import { cn } from "@/shared/lib/cn"
import { Container } from "@/shared/ui/container"
import { QueryState } from "@/shared/ui/query-state"

const EMPTY_STATS: StatsData = {
    total_plays: 0,
    total_play_time: 0,
    plays_last_30_days: [],
    top_songs: [],
    top_artists: [],
    genres: [],
    cached: false,
}

export default function StatsPage() {
    useTitle("Stats")
    const statsQuery = useStats()
    const recalculate = useRecalculateStats()
    const setPlaylist = usePlayerStore((s) => s.setPlaylist)
    const stats = statsQuery.data ?? EMPTY_STATS

    return (
        <Container>
            <div className='mb-8 flex flex-wrap items-end justify-between gap-4'>
                <div className='flex items-center gap-3'>
                    <span aria-hidden='true' className='bg-primary h-9 w-1 shrink-0 rounded-full' />
                    <div>
                        <h1 className='text-3xl font-bold tracking-tight dark:text-white'>
                            Your <span className='text-primary'>Stats</span>
                        </h1>
                        <p className='text-fg-muted mt-1 text-sm'>How you listen, at a glance</p>
                    </div>
                </div>
                <button
                    type='button'
                    onClick={() => recalculate.mutate()}
                    disabled={recalculate.isPending}
                    className='bg-surface hover:border-brand-200 focus-visible:ring-ring flex h-10 cursor-pointer items-center gap-2 rounded-xl border px-4 text-sm font-medium transition-all focus-visible:ring-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/10 dark:text-white'
                >
                    <RefreshCw
                        aria-hidden
                        className={cn(
                            "text-primary size-4",
                            recalculate.isPending && "animate-spin",
                        )}
                    />
                    Refresh
                </button>
            </div>

            <QueryState
                query={{
                    isLoading: statsQuery.isLoading && !statsQuery.data,
                    isError: statsQuery.isError,
                    refetch: statsQuery.refetch,
                }}
            >
                <StatsSummary stats={stats} />

                <div className='mb-8'>
                    <h2 className='mb-4 text-lg font-bold dark:text-white'>Listening Activity</h2>
                    <div className='border-ink-200 bg-surface rounded-2xl border p-6 shadow-sm dark:border-white/10'>
                        <ListeningChart data={stats.plays_last_30_days ?? []} />
                    </div>
                </div>

                <div className='grid grid-cols-1 gap-8 lg:grid-cols-2'>
                    <TopArtistsList artists={stats.top_artists ?? []} />
                    <TopSongsList
                        songs={stats.top_songs ?? []}
                        onPlay={(songs, index) => setPlaylist(songs, index, "stats")}
                    />
                </div>

                <TopGenres genres={stats.genres ?? []} />
            </QueryState>
        </Container>
    )
}
