import { Download, ListMusic } from "lucide-react"

import { formatHistoryTime, historyItemToSong } from "@/features/history/lib/history-format"
import type { HistoryItem } from "@/features/history/types"
import type { Song } from "@/shared/types"
import { SongRow } from "@/shared/ui/song-row"

interface HistoryDayGroupProps {
    day: string
    items: HistoryItem[]
    onPlay: (item: HistoryItem) => void
    onAddToQueue: (song: Song) => void
    onDownload: (songId: string) => void
}

export function HistoryDayGroup({
    day,
    items,
    onPlay,
    onAddToQueue,
    onDownload,
}: HistoryDayGroupProps) {
    return (
        <section aria-label={day}>
            <h2 className='text-fg-muted mb-2 text-sm font-bold uppercase'>{day}</h2>
            <div className='flex flex-col gap-2'>
                {items.map((item) => {
                    const song = historyItemToSong(item)
                    if (!song) return null
                    return (
                        <SongRow
                            key={item.id}
                            song={song}
                            onPlay={() => onPlay(item)}
                            actions={[
                                {
                                    label: "Add to Queue",
                                    icon: ListMusic,
                                    onClick: () => onAddToQueue(song),
                                },
                                {
                                    label: "Download",
                                    icon: Download,
                                    onClick: () => onDownload(song.id),
                                },
                            ]}
                            trailing={
                                <span className='text-ink-400 order-first text-xs'>
                                    {formatHistoryTime(item.played_at)}
                                </span>
                            }
                        />
                    )
                })}
            </div>
        </section>
    )
}
