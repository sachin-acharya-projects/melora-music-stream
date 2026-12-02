import { type PlaylistOption } from "@/services/playlist.service"
import { AnimatePresence, motion } from "framer-motion"
import { CheckSquare, Download, ListEnd, Loader2, Play, Plus, Trash2 } from "lucide-react"
import PlaylistSelector from "../playlist-selector/playlist-selector"

interface BulkActionBarProps {
    isVisible: boolean
    selectedCount: number
    totalCount: number
    onSelectAll: () => void
    onPlay: () => void
    playlists: PlaylistOption[]
    playlistValue: string
    onPlaylistValueChange: (val: string) => void
    onAddToPlaylist: () => void
    isPlaylistLoading: boolean
    onAddToQueue: () => void
    onDownload: () => void
    onDelete?: () => void
    onClear: () => void
}

export default function BulkActionBar({
    isVisible,
    selectedCount,
    totalCount,
    onSelectAll,
    onPlay,
    playlists,
    playlistValue,
    onPlaylistValueChange,
    onAddToPlaylist,
    isPlaylistLoading,
    onAddToQueue,
    onDownload,
    onDelete,
    onClear,
}: BulkActionBarProps) {
    const isAllSelected = selectedCount === totalCount

    return (
        <AnimatePresence>
            {isVisible && (
                <motion.div
                    initial={{ y: 80, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: 80, opacity: 0 }}
                    transition={{ duration: 0.25 }}
                    className='z-modal border-primary/20 bg-popover/90 fixed bottom-20 left-1/2 flex max-w-[calc(100vw-1.5rem)] -translate-x-1/2 flex-wrap items-center justify-center gap-2 rounded-2xl border px-4 py-3 shadow-2xl backdrop-blur-md md:bottom-6 md:max-w-none md:gap-6 md:px-6'
                >
                    <p className='font-bold whitespace-nowrap text-inherit'>
                        {selectedCount} selected
                    </p>

                    <div className='flex items-center gap-3'>
                        <button
                            onClick={onSelectAll}
                            className='bg-primary-soft text-primary hover:bg-primary hover:text-primary-foreground flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2 font-bold transition-all'
                            aria-label='Toggle All'
                        >
                            <CheckSquare className='h-4 w-4' />
                            <span>{isAllSelected ? "Deselect All" : "Select All"}</span>
                        </button>

                        <button
                            onClick={onPlay}
                            className='bg-primary flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2 font-bold text-white transition-transform active:scale-95'
                        >
                            <Play className='h-4 w-4 fill-current' /> Play
                        </button>

                        <div className='border-border flex items-center gap-2 px-3'>
                            <PlaylistSelector
                                playlists={playlists}
                                value={playlistValue}
                                onChange={onPlaylistValueChange}
                                className='w-48'
                            />
                            <button
                                onClick={onAddToPlaylist}
                                disabled={!playlistValue || isPlaylistLoading}
                                className='flex min-w-20 cursor-pointer items-center justify-center gap-1 rounded-lg bg-emerald-600 px-3 py-2 font-bold text-white hover:bg-emerald-700 disabled:opacity-50'
                            >
                                {isPlaylistLoading ? (
                                    <Loader2 className='h-4 w-4 animate-spin' />
                                ) : (
                                    <Plus className='h-4 w-4' />
                                )}
                                <span>Add</span>
                            </button>
                        </div>

                        <button
                            onClick={onAddToQueue}
                            className='bg-surface-3 hover:bg-muted cursor-pointer rounded-lg px-4 py-2 font-bold whitespace-nowrap text-inherit'
                            aria-label='Add to Collection'
                        >
                            <ListEnd className='h-4 w-4' />
                            {/* Collection */}
                        </button>

                        <button
                            onClick={onDownload}
                            className='border-border bg-surface-2 text-foreground hover:bg-surface-3 flex cursor-pointer items-center gap-2 rounded-lg border px-4 py-2 font-bold transition-colors'
                        >
                            <Download className='h-4 w-4' /> Download
                        </button>

                        {onDelete && (
                            <button
                                onClick={onDelete}
                                className='bg-surface-2 text-foreground hover:bg-primary-soft hover:text-primary flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2 font-bold'
                            >
                                <Trash2 className='h-4 w-4' /> Delete
                            </button>
                        )}
                    </div>

                    <button
                        onClick={onClear}
                        className='text-muted-foreground hover:text-foreground cursor-pointer'
                    >
                        Clear
                    </button>
                </motion.div>
            )}
        </AnimatePresence>
    )
}
