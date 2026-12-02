import { formatDuration } from "@/lib/utils"
import { type Song } from "@/types"
import { Reorder, useDragControls } from "framer-motion"
import { Download, GripVertical, ListMusic, Play } from "lucide-react"

interface ReorderItemProps {
    song: Song
    selectedSongIds: string[]
    toggleSelect: (id: string, e: React.MouseEvent) => void
    handlePlay: () => void
    onAddToQueue?: () => void
    onDownload?: () => void
}

export default function ReorderItem({
    song,
    selectedSongIds,
    toggleSelect,
    handlePlay,
    onAddToQueue,
    onDownload,
}: ReorderItemProps) {
    const controls = useDragControls()
    const isSelected = selectedSongIds.includes(song.id)

    return (
        <Reorder.Item value={song} dragListener={false} dragControls={controls} className='w-full'>
            <div
                onClick={(e) => toggleSelect(song.id, e)}
                className={`group flex cursor-pointer items-center gap-4 rounded-lg border p-2 transition-all select-none ${
                    isSelected
                        ? "border-primary/40 bg-primary-soft"
                        : "border-border bg-card hover:border-primary/30"
                }`}
            >
                <div
                    onPointerDown={(e) => controls.start(e)}
                    className='drag-handle text-muted-foreground hover:text-foreground cursor-grab p-2 active:cursor-grabbing'
                >
                    <GripVertical className='h-4 w-4' />
                </div>
                <div className='relative h-14 w-24 shrink-0 overflow-hidden rounded-md'>
                    {song.thumbnail ? (
                        <img
                            src={song.thumbnail}
                            alt={song.title}
                            loading='lazy'
                            decoding='async'
                            referrerPolicy='no-referrer'
                            className='h-full w-full object-cover'
                        />
                    ) : (
                        <div className='bg-primary-soft flex h-full w-full items-center justify-center' />
                    )}
                    <div className='absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-hover:opacity-100 max-md:opacity-100'>
                        <button
                            onClick={(e) => {
                                e.stopPropagation()
                                handlePlay()
                            }}
                            className='bg-primary text-primary-foreground cursor-pointer rounded-full p-1.5 shadow-lg'
                            aria-label='Play now'
                        >
                            <Play className='h-4 w-4 translate-x-0.5 fill-current' />
                        </button>
                    </div>
                </div>
                <div className='min-w-0 flex-1'>
                    <h3 className='text-foreground truncate text-sm font-semibold'>
                        {song.title || "Unknown Title"}
                    </h3>
                    <p className='text-muted-foreground truncate text-xs'>
                        {song.uploader || "Unknown Artist"}
                    </p>
                </div>
                <div className='flex items-center gap-2 pr-2'>
                    <span className='text-muted-foreground mr-2 text-xs font-medium'>
                        {formatDuration(song.duration)}
                    </span>
                    {onAddToQueue && (
                        <button
                            onClick={(e) => {
                                e.stopPropagation()
                                onAddToQueue()
                            }}
                            className='text-muted-foreground hover:text-primary hover:bg-secondary flex h-8 w-8 items-center justify-center rounded-md transition-colors'
                            aria-label='Add to queue'
                        >
                            <ListMusic className='h-4 w-4' />
                        </button>
                    )}
                    {onDownload && (
                        <button
                            onClick={(e) => {
                                e.stopPropagation()
                                onDownload()
                            }}
                            className='text-muted-foreground hover:text-primary hover:bg-secondary flex h-8 w-8 items-center justify-center rounded-md transition-colors'
                            aria-label='Download'
                        >
                            <Download className='h-4 w-4' />
                        </button>
                    )}
                    {isSelected && (
                        <div className='bg-primary text-primary-foreground ml-2 flex h-5 w-5 items-center justify-center rounded text-[10px]'>
                            ✓
                        </div>
                    )}
                </div>
            </div>
        </Reorder.Item>
    )
}
