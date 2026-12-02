import { type PlaylistOption } from "@/features/playlists/api"
import { AnimatePresence, motion } from "framer-motion"
import { CheckSquare, Download, ListEnd, Loader2, Play, Plus, Trash2 } from "lucide-react"
import { PlaylistSelector } from "@/features/playlists/components/playlist-selector"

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

export function BulkActionBar({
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
                    className='z-nav border-primary/20 fixed bottom-20 left-1/2 flex max-w-[calc(100vw-1.5rem)] -translate-x-1/2 flex-wrap items-center justify-center gap-2 rounded-2xl border bg-white/90 px-4 py-3 shadow-2xl backdrop-blur-md md:bottom-6 md:max-w-none md:gap-6 md:px-6 dark:border-white/10 dark:bg-black/90'
                >
                    <p className='text-sm font-bold whitespace-nowrap dark:text-white'>
                        {selectedCount} selected
                    </p>

                    <div className='flex items-center gap-3'>
                        <button
                            onClick={onSelectAll}
                            className='bg-brand-100 text-primary-hover hover:bg-primary-hover dark:bg-brand-950 flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold transition-all hover:text-white'
                            title='Toggle All'
                        >
                            <CheckSquare className='h-4 w-4' />
                            <span>{isAllSelected ? "Deselect All" : "Select All"}</span>
                        </button>

                        <button
                            onClick={onPlay}
                            className='bg-primary-hover flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold text-white transition-transform active:scale-95'
                        >
                            <Play className='h-4 w-4 fill-current' /> Play
                        </button>

                        <div className='flex items-center gap-2 border-x px-3 dark:border-white/10'>
                            <PlaylistSelector
                                playlists={playlists}
                                value={playlistValue}
                                onChange={onPlaylistValueChange}
                                className='w-48'
                            />
                            <button
                                onClick={onAddToPlaylist}
                                disabled={!playlistValue || isPlaylistLoading}
                                className='flex min-w-20 cursor-pointer items-center justify-center gap-1 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50'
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
                            className='bg-ink-200 text-ink-700 hover:bg-ink-300 cursor-pointer rounded-lg px-4 py-2 text-sm font-bold whitespace-nowrap dark:bg-white/10 dark:text-white dark:hover:bg-white/20'
                            title='Add to Collection'
                        >
                            <ListEnd className='h-4 w-4' />
                            {/* Collection */}
                        </button>

                        <button
                            onClick={onDownload}
                            className='flex cursor-pointer items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-bold text-white transition-transform active:scale-95'
                        >
                            <Download className='h-4 w-4' /> Download
                        </button>

                        {onDelete && (
                            <button
                                onClick={onDelete}
                                className='bg-ink-100 text-fg-soft hover:bg-primary-soft hover:text-primary-hover dark:hover:bg-primary/10 flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold dark:bg-white/5'
                            >
                                <Trash2 className='h-4 w-4' /> Delete
                            </button>
                        )}
                    </div>

                    <button
                        onClick={onClear}
                        className='text-fg-muted hover:text-ink-700 cursor-pointer text-sm dark:hover:text-white'
                    >
                        Clear
                    </button>
                </motion.div>
            )}
        </AnimatePresence>
    )
}
