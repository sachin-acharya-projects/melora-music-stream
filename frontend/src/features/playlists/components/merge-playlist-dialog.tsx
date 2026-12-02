import type { MergeState } from "@/features/playlists/hooks/use-playlist-menu"
import type { Playlist } from "@/shared/types"
import { Dialog } from "@/shared/ui/dialog"
import { ChevronDown, GitMerge, Loader2 } from "lucide-react"
import { useId } from "react"

interface MergePlaylistDialogProps {
    merge: MergeState
    playlists: Playlist[]
    isLoading: boolean
    onTargetChange: (targetId: string) => void
    onConfirm: () => void
    onCancel: () => void
}

export function MergePlaylistDialog({
    merge,
    playlists,
    isLoading,
    onTargetChange,
    onConfirm,
    onCancel,
}: MergePlaylistDialogProps) {
    const selectId = useId()
    return (
        <Dialog
            open
            onOpenChange={(open) => !open && onCancel()}
            title='Merge into another playlist'
            className='dark:bg-card max-w-xl shadow-xl'
        >
            <div className='flex flex-col gap-4'>
                <div className='border-ink-200 bg-ink-50 rounded-xl border p-3 text-sm dark:border-white/10 dark:bg-black/30'>
                    <p className='text-ink-500 text-xs tracking-wider uppercase'>Source</p>
                    <p className='mt-1 font-medium capitalize dark:text-white'>
                        {merge.playlist.name}
                    </p>
                    <p className='text-ink-500 text-xs'>{merge.sourceSongs.length} songs</p>
                </div>

                <div className='flex flex-col gap-1.5'>
                    <label
                        htmlFor={selectId}
                        className='text-ink-700 dark:text-ink-300 text-sm font-medium'
                    >
                        Merge into
                    </label>
                    <div className='relative'>
                        <select
                            id={selectId}
                            value={merge.targetId}
                            onChange={(e) => onTargetChange(e.target.value)}
                            className='bg-ink-50 h-11 w-full cursor-pointer appearance-none rounded-lg border px-3 pr-10 text-sm dark:border-white/5 dark:bg-black dark:text-white'
                        >
                            {playlists
                                .filter((p) => p.id !== merge.playlist.id)
                                .map((p) => (
                                    <option key={p.id} value={p.id} className='capitalize'>
                                        {p.name}
                                    </option>
                                ))}
                        </select>
                        <ChevronDown className='text-ink-400 pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2' />
                    </div>
                    <p className='text-ink-400 text-xs'>Songs already in the target are skipped.</p>
                </div>

                <div className='flex justify-end gap-2 pt-2'>
                    <button
                        type='button'
                        onClick={onCancel}
                        className='text-ink-600 focus-visible:ring-ring dark:text-ink-300 cursor-pointer rounded-lg px-4 py-2 text-sm font-medium transition-colors hover:bg-black/5 focus-visible:ring-2 focus-visible:outline-none dark:hover:bg-white/5'
                    >
                        Cancel
                    </button>
                    <button
                        type='button'
                        onClick={onConfirm}
                        disabled={isLoading || !merge.targetId}
                        className='bg-primary-hover hover:bg-primary-active focus-visible:ring-ring flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-white transition-colors focus-visible:ring-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50'
                    >
                        {isLoading ? (
                            <Loader2 className='h-4 w-4 animate-spin' />
                        ) : (
                            <GitMerge className='h-4 w-4' />
                        )}
                        Merge
                    </button>
                </div>
            </div>
        </Dialog>
    )
}
