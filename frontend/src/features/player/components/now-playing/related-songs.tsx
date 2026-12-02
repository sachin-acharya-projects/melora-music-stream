import { useRelatedSongs } from "@/features/player/hooks/use-related-songs"
import { usePlayerStore } from "@/features/player/store"
import type { Song } from "@/shared/types"
import { formatDuration } from "@/shared/lib/format"
import { QueryState } from "@/shared/ui/query-state"
import { SongThumb } from "@/shared/ui/song-thumb"
import { ListPlus, Play, Sparkles } from "lucide-react"
import { toast } from "react-toastify"

const ICON_BUTTON =
    "cursor-pointer rounded-full p-1.5 text-gray-400 transition-colors hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"

function playRelated(songs: Song[], index: number) {
    if (songs.length === 0) return
    usePlayerStore.setState({
        playlist: songs.map((s) => ({ ...s, queueId: s.id })),
        currentIndex: index,
        currentSong: { ...songs[index], queueId: songs[index].id },
        isPlaying: true,
        progress: 0,
    })
    void usePlayerStore.getState().syncWithBackend()
}

export function RelatedSongs({ songId }: { songId: string }) {
    const query = useRelatedSongs(songId)
    const addToQueueNext = usePlayerStore((s) => s.addToQueueNext)
    const songs = query.data ?? []

    return (
        <QueryState
            query={query}
            // No placeholder while loading: the section simply appears when ready.
            loading={<></>}
            errorTitle="Couldn't load similar songs"
            errorClassName='py-8'
            isEmpty={songs.length === 0}
            empty={null}
        >
            <section
                aria-labelledby='related-songs-heading'
                className='flex flex-col gap-3 border-t border-gray-200 pt-6 dark:border-white/10'
            >
                <div className='flex items-center justify-between gap-3'>
                    <div className='flex items-center gap-2'>
                        <Sparkles className='h-4 w-4 shrink-0 text-primary' />
                        <div className='flex flex-col gap-0.5'>
                            <h3
                                id='related-songs-heading'
                                className='text-sm font-bold text-gray-900 dark:text-white'
                            >
                                Play something similar
                            </h3>
                            <p className='text-xs text-fg-muted'>Similar songs picked for you</p>
                        </div>
                    </div>
                    <button
                        type='button'
                        onClick={() => playRelated(songs, 0)}
                        className='flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg bg-primary-hover px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-primary-active focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none'
                        title='Play all similar songs'
                    >
                        <Play className='h-3.5 w-3.5 fill-current' /> Play all
                    </button>
                </div>
                <ul className='flex flex-col gap-1'>
                    {songs.map((song, index) => (
                        <li
                            key={song.id}
                            className='group flex items-center gap-3 rounded-xl p-2 transition-colors hover:bg-gray-50 dark:hover:bg-white/5'
                        >
                            <div className='h-10 w-10 shrink-0 overflow-hidden rounded-lg'>
                                <SongThumb song={song} />
                            </div>
                            <div className='min-w-0 flex-1'>
                                <p className='truncate text-sm font-medium dark:text-white'>
                                    {song.title}
                                </p>
                                <p className='truncate text-xs text-fg-muted'>{song.uploader}</p>
                            </div>
                            <span className='text-xs text-gray-400'>
                                {formatDuration(song.duration)}
                            </span>
                            <button
                                type='button'
                                onClick={() => playRelated(songs, index)}
                                className={ICON_BUTTON}
                                title='Play'
                                aria-label={`Play ${song.title}`}
                            >
                                <Play className='h-4 w-4 fill-current' />
                            </button>
                            <button
                                type='button'
                                onClick={() => {
                                    addToQueueNext(song)
                                    toast.success(`"${song.title}" added to play next`)
                                }}
                                className={ICON_BUTTON}
                                title='Play next'
                                aria-label={`Play ${song.title} next`}
                            >
                                <ListPlus className='h-4 w-4' />
                            </button>
                        </li>
                    ))}
                </ul>
            </section>
        </QueryState>
    )
}
