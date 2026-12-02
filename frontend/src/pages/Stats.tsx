import { ListeningChart } from "@/components/listening-chart/listening-chart"
import { StatsCard } from "@/components/stats-card/stats-card"
import { useRecalculateStats, useStats } from "@/hooks/useStats"
import { useTitle } from "@/hooks/useTitle"
import { formatPlayTime, formatTotalPlayTime } from "@/lib/utils"
import { usePlayerStore } from "@/hooks/usePlayer"
import { type StatSong } from "@/types"
import { Activity, Clock, Loader2, Mic2, Music2, RefreshCw, TrendingUp } from "lucide-react"
import { useState } from "react"
import { useNavigate } from "react-router-dom"

const toSong = (song: StatSong) => ({
    id: song.id,
    title: song.title ?? "",
    uploader: song.uploader ?? "",
    thumbnail: song.thumbnail ?? "",
    duration: song.duration ?? 0,
    created_at: "",
})

export default function Stats() {
    useTitle("Stats")
    const navigate = useNavigate()
    const { data, isLoading } = useStats()
    const recalculate = useRecalculateStats()
    const setPlaylist = usePlayerStore((s) => s.setPlaylist)

    const [songPage, setSongPage] = useState(1)

    if (isLoading && !data) {
        return (
            <div className='flex justify-center pt-20'>
                <Loader2 className='text-primary h-12 w-12 animate-spin' aria-hidden />
            </div>
        )
    }

    const stats = data ?? {
        total_plays: 0,
        total_play_time: 0,
        plays_last_30_days: [],
        top_songs: [],
        top_artists: [],
        genres: [],
        cached: false,
    }

    const topSongs = stats.top_songs ?? []
    const topArtists = stats.top_artists ?? []
    const genres = stats.genres ?? []
    const maxArtistPlays = Math.max(1, ...topArtists.map((a) => a.plays))
    const maxGenrePlays = Math.max(1, ...genres.map((g) => g.plays))

    const SONGS_PER_PAGE = 10
    const totalSongPages = Math.max(1, Math.ceil(topSongs.length / SONGS_PER_PAGE))

    if (songPage > totalSongPages) {
        setSongPage(totalSongPages)
    }

    const safePage = Math.min(songPage, totalSongPages)
    const pagedTopSongs = topSongs.slice((safePage - 1) * SONGS_PER_PAGE, safePage * SONGS_PER_PAGE)

    return (
        <div className='max-w-content mx-auto w-full px-4 pt-4 pb-40'>
            <div className='mb-8 flex flex-wrap items-end justify-between gap-4'>
                <div>
                    <h1 className='text-foreground text-3xl font-bold'>
                        Your <span className='text-primary'>Stats</span>
                    </h1>
                    <p className='text-muted-foreground mt-1 text-sm'>
                        How you listen, at a glance
                    </p>
                </div>
                <button
                    type='button'
                    onClick={() => recalculate.mutate()}
                    disabled={recalculate.isPending}
                    className='border-border bg-card text-foreground hover:border-primary/40 flex h-10 cursor-pointer items-center gap-2 rounded-md border px-4 text-sm font-medium transition-colors duration-[150ms] disabled:cursor-not-allowed disabled:opacity-50'
                >
                    <RefreshCw
                        className={`text-primary h-4 w-4 ${recalculate.isPending ? "animate-spin" : ""}`}
                        aria-hidden
                    />
                    Refresh
                </button>
            </div>

            <div className='mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3'>
                <StatsCard
                    icon={Activity}
                    label='Total Plays'
                    value={stats.total_plays.toLocaleString()}
                />
                <StatsCard
                    icon={Clock}
                    label='Play Time'
                    value={formatTotalPlayTime(stats.total_play_time)}
                    hint={`~${formatPlayTime(stats.total_play_time)} all time`}
                />
                <StatsCard
                    icon={TrendingUp}
                    label='Last 30 Days'
                    value={stats.plays_last_30_days
                        .reduce((acc, d) => acc + d.plays, 0)
                        .toLocaleString()}
                    hint={`${stats.plays_last_30_days.length} active days`}
                />
            </div>

            <div className='mb-8'>
                <h2 className='text-foreground mb-4 text-lg font-bold'>Listening Activity</h2>
                <div className='border-border bg-card rounded-xl border p-6 shadow-sm'>
                    <ListeningChart data={stats.plays_last_30_days ?? []} />
                </div>
            </div>

            <div className='grid grid-cols-1 gap-8 lg:grid-cols-2'>
                <section>
                    <h2 className='text-foreground mb-4 text-lg font-bold'>Top Artists</h2>
                    {topArtists.length === 0 ? (
                        <p className='text-muted-foreground py-10 text-center text-sm'>
                            No data yet.
                        </p>
                    ) : (
                        <div className='border-border bg-card flex max-h-[560px] flex-col gap-2 overflow-y-auto rounded-xl border p-4 shadow-sm'>
                            {topArtists.map((artist, index) => (
                                <button
                                    key={artist.name}
                                    type='button'
                                    onClick={() =>
                                        navigate(
                                            `/artists/${artist.name
                                                .toLowerCase()
                                                .replace(/[^a-z0-9]+/g, "-")
                                                .replace(/^-|-$/g, "")}`,
                                        )
                                    }
                                    className='text-foreground hover:bg-surface-2 flex cursor-pointer items-center gap-3 rounded-lg px-2 py-2 text-left transition-colors duration-[150ms]'
                                >
                                    <span className='text-muted-foreground w-5 text-sm font-bold'>
                                        {index + 1}
                                    </span>
                                    <div className='bg-primary-soft text-primary flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold'>
                                        {artist.name.charAt(0).toUpperCase()}
                                    </div>
                                    <div className='min-w-0 flex-1'>
                                        <div className='flex items-center justify-between gap-2'>
                                            <p className='text-foreground truncate text-sm font-semibold'>
                                                {artist.name}
                                            </p>
                                            <p className='text-muted-foreground shrink-0 text-xs'>
                                                {artist.plays}{" "}
                                                {artist.plays === 1 ? "play" : "plays"}
                                            </p>
                                        </div>
                                        <div className='bg-surface-3 mt-1.5 h-1.5 overflow-hidden rounded-full'>
                                            <div
                                                className='bg-primary h-full rounded-full'
                                                style={{
                                                    width: `${(artist.plays / maxArtistPlays) * 100}%`,
                                                }}
                                            />
                                        </div>
                                    </div>
                                </button>
                            ))}
                        </div>
                    )}
                </section>

                <section>
                    <h2 className='text-foreground mb-4 text-lg font-bold'>Top Songs</h2>
                    {topSongs.length === 0 ? (
                        <p className='text-muted-foreground py-10 text-center text-sm'>
                            No data yet.
                        </p>
                    ) : (
                        <div className='border-border bg-card flex max-h-[560px] flex-col overflow-hidden rounded-xl border shadow-sm'>
                            <div className='flex flex-col gap-2 overflow-y-auto p-2'>
                                {pagedTopSongs.map((entry) => (
                                    <div
                                        key={entry.song.id}
                                        onClick={() =>
                                            setPlaylist(
                                                topSongs.map((e) => toSong(e.song)),
                                                0,
                                                "stats",
                                            )
                                        }
                                        className='border-border bg-card group hover:border-primary/40 flex cursor-pointer items-center gap-3 rounded-lg border p-2 transition-colors duration-[150ms]'
                                    >
                                        {entry.song.thumbnail ? (
                                            <img
                                                src={entry.song.thumbnail}
                                                alt={entry.song.title ?? ""}
                                                loading='lazy'
                                                decoding='async'
                                                referrerPolicy='no-referrer'
                                                className='h-10 w-10 shrink-0 rounded-lg object-cover'
                                            />
                                        ) : (
                                            <span className='bg-primary-soft text-primary flex h-10 w-10 shrink-0 items-center justify-center rounded-lg'>
                                                <Music2 className='h-5 w-5' aria-hidden />
                                            </span>
                                        )}
                                        <div className='min-w-0 flex-1'>
                                            <p className='text-foreground truncate text-sm font-semibold'>
                                                {entry.song.title || "Unknown Title"}
                                            </p>
                                            <p className='text-muted-foreground truncate text-xs'>
                                                {entry.song.uploader || "Unknown Artist"}
                                            </p>
                                        </div>
                                        <span className='bg-primary-soft text-primary shrink-0 rounded-full px-2 py-0.5 text-xs font-medium'>
                                            {entry.count}
                                        </span>
                                    </div>
                                ))}
                            </div>
                            {totalSongPages > 1 && (
                                <div className='border-border flex items-center justify-between border-t px-3 py-2.5'>
                                    <button
                                        type='button'
                                        onClick={() => setSongPage((p) => Math.max(1, p - 1))}
                                        disabled={safePage <= 1}
                                        className='text-muted-foreground hover:bg-surface-2 hover:text-foreground cursor-pointer rounded-md px-3 py-1.5 text-sm font-medium transition-colors duration-[150ms] disabled:cursor-not-allowed disabled:opacity-40'
                                    >
                                        Previous
                                    </button>
                                    <span className='text-muted-foreground text-xs'>
                                        Page {safePage} of {totalSongPages}
                                    </span>
                                    <button
                                        type='button'
                                        onClick={() =>
                                            setSongPage((p) => Math.min(totalSongPages, p + 1))
                                        }
                                        disabled={safePage >= totalSongPages}
                                        className='text-muted-foreground hover:bg-surface-2 hover:text-foreground cursor-pointer rounded-md px-3 py-1.5 text-sm font-medium transition-colors duration-[150ms] disabled:cursor-not-allowed disabled:opacity-40'
                                    >
                                        Next
                                    </button>
                                </div>
                            )}
                        </div>
                    )}
                </section>
            </div>

            <section className='mt-8'>
                <h2 className='text-foreground mb-4 text-lg font-bold'>Top Genres</h2>
                {genres.length === 0 ? (
                    <p className='text-muted-foreground py-10 text-center text-sm'>
                        No genre data yet. Listen to more music to see your genre breakdown.
                    </p>
                ) : (
                    <div className='flex flex-wrap gap-2'>
                        {genres.map((genre) => (
                            <div
                                key={genre.name}
                                className='border-border bg-card flex items-center gap-2 rounded-md border px-3 py-2 shadow-sm'
                            >
                                <Mic2 className='text-primary h-4 w-4' aria-hidden />
                                <span className='text-foreground text-sm font-medium capitalize'>
                                    {genre.name}
                                </span>
                                <div className='bg-surface-3 h-1.5 w-16 overflow-hidden rounded-full'>
                                    <div
                                        className='bg-primary h-full rounded-full'
                                        style={{
                                            width: `${(genre.plays / maxGenrePlays) * 100}%`,
                                        }}
                                    />
                                </div>
                                <span className='text-muted-foreground text-xs'>{genre.plays}</span>
                            </div>
                        ))}
                    </div>
                )}
            </section>
        </div>
    )
}
