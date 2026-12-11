import { Reorder } from "framer-motion"
import { Target } from "lucide-react"
import { toast } from "react-toastify"

import { QueueItemMenu } from "@/features/player/components/queue-item-menu"
import { useActiveQueueItem } from "@/features/player/hooks/use-active-queue-item"
import { usePlayerStore } from "@/features/player/store"
import type { PlaylistItem } from "@/features/player/types"
import { cn } from "@/shared/lib/cn"
import { downloadSong } from "@/shared/lib/download"
import { SongRow } from "@/shared/ui/song-row"

function playQueueItem(item: PlaylistItem, index: number) {
    usePlayerStore.setState({
        currentIndex: index,
        currentSong: item,
        isPlaying: true,
        progress: 0,
    })
}

export function UpNextList({ onAddToPlaylist }: { onAddToPlaylist: (item: PlaylistItem) => void }) {
    const playlist = usePlayerStore((s) => s.playlist)
    const currentIndex = usePlayerStore((s) => s.currentIndex)
    const isPlaying = usePlayerStore((s) => s.isPlaying)
    const reorderPlaylist = usePlayerStore((s) => s.reorderPlaylist)
    const addToQueueNext = usePlayerStore((s) => s.addToQueueNext)
    const removeFromQueue = usePlayerStore((s) => s.removeFromQueue)
    const { listRef, activeItemRef, isCurrentOffscreen, scrollToActive } = useActiveQueueItem([
        currentIndex,
        playlist,
    ])

    return (
        <>
            <div className='flex items-center gap-2'>
                <button
                    type='button'
                    onClick={scrollToActive}
                    className={cn(
                        "focus-visible:ring-ring flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:ring-2 focus-visible:outline-none",
                        isCurrentOffscreen
                            ? "border-brand-200 bg-primary-soft text-primary-hover hover:bg-brand-100 dark:border-primary/20 dark:bg-primary/10 dark:hover:bg-primary/20"
                            : "border-line text-fg-muted hover:border-brand-200 hover:text-primary dark:hover:text-primary",
                    )}
                    title='Scroll to current song'
                >
                    <Target className={cn("size-4", isCurrentOffscreen && "animate-pulse")} />
                    Now playing
                </button>
                <span className='text-ink-500 ml-auto text-sm'>{playlist.length} songs</span>
            </div>

            <div
                ref={listRef}
                className='relative flex max-h-[55vh] flex-col gap-2 overflow-y-auto pr-2'
            >
                <Reorder.Group
                    axis='y'
                    values={playlist}
                    onReorder={reorderPlaylist}
                    className='flex flex-col gap-2'
                >
                    {playlist.map((item, index) => (
                        <SongRow
                            key={item.queueId}
                            variant='queue'
                            song={item}
                            reorderValue={item}
                            active={index === currentIndex}
                            playing={isPlaying}
                            activeRef={index === currentIndex ? activeItemRef : undefined}
                            onPlay={() => playQueueItem(item, index)}
                            trailing={
                                <QueueItemMenu
                                    title={item.title}
                                    onPlayNext={() => {
                                        addToQueueNext(item)
                                        toast.success(`"${item.title}" added to play next`)
                                    }}
                                    onAddToPlaylist={() => onAddToPlaylist(item)}
                                    onDownload={() => void downloadSong(item.id)}
                                    onRemove={() => removeFromQueue(item.queueId)}
                                />
                            }
                        />
                    ))}
                </Reorder.Group>
            </div>
        </>
    )
}
