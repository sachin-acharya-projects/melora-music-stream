import { AnimatePresence, motion } from "framer-motion"
import { CheckSquare, Play, Trash2 } from "lucide-react"

import { cn } from "@/shared/lib/cn"
import { FOCUS_RING } from "@/shared/lib/focus-ring"

interface PlaylistSelectionBarProps {
    selectedCount: number
    totalCount: number
    onToggleAll: () => void
    onPlay: () => void
    onDelete: () => void
    onClear: () => void
}

export function PlaylistSelectionBar({
    selectedCount,
    totalCount,
    onToggleAll,
    onPlay,
    onDelete,
    onClear,
}: PlaylistSelectionBarProps) {
    return (
        <AnimatePresence>
            {selectedCount > 0 && (
                <motion.div
                    role='toolbar'
                    aria-label='Selected playlists'
                    initial={{ y: 80, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: 80, opacity: 0 }}
                    transition={{ duration: 0.25 }}
                    className='z-nav border-primary/20 fixed bottom-6 left-1/2 flex -translate-x-1/2 items-center gap-6 rounded-2xl border bg-white/90 px-6 py-3 shadow-2xl backdrop-blur-md dark:border-white/10 dark:bg-black/90'
                >
                    <p className='text-sm font-bold whitespace-nowrap dark:text-white'>
                        {selectedCount} selected
                    </p>

                    <div className='flex items-center gap-3'>
                        <button
                            type='button'
                            onClick={onToggleAll}
                            className={cn(
                                "bg-brand-100 text-primary-hover hover:bg-primary-hover dark:bg-brand-950 flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold transition-all hover:text-white",
                                FOCUS_RING,
                            )}
                            title='Toggle All'
                        >
                            <CheckSquare className='size-4' />
                            <span>
                                {selectedCount === totalCount ? "Deselect All" : "Select All"}
                            </span>
                        </button>
                        <button
                            type='button'
                            onClick={onPlay}
                            className={cn(
                                "bg-primary-hover flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold text-white transition-transform active:scale-95",
                                FOCUS_RING,
                            )}
                        >
                            <Play className='size-4 fill-current' /> Play
                        </button>
                        <button
                            type='button'
                            onClick={onDelete}
                            className={cn(
                                "bg-ink-100 text-ink-700 hover:bg-primary-soft hover:text-primary-hover dark:text-ink-300 dark:hover:bg-primary/10 flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold dark:bg-white/5",
                                FOCUS_RING,
                            )}
                        >
                            <Trash2 className='size-4' /> Delete
                        </button>
                    </div>

                    <button
                        type='button'
                        onClick={onClear}
                        className={cn(
                            "text-ink-500 hover:text-ink-700 dark:text-ink-400 cursor-pointer rounded-sm text-sm dark:hover:text-white",
                            FOCUS_RING,
                        )}
                    >
                        Clear
                    </button>
                </motion.div>
            )}
        </AnimatePresence>
    )
}
