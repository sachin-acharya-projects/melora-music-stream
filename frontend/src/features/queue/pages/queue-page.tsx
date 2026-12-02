import { ConfirmDialog } from "@/shared/ui/confirm-dialog"
import { PlaylistSelector, usePlaylists } from "@/features/playlists"
import { usePlayerStore } from "@/features/player"
import { useQueueStore } from "@/features/queue/store"
import { useTitle } from "@/shared/hooks/use-title"
import { downloadSong } from "@/shared/lib/download"
import { MESSAGES } from "@/shared/lib/messages"
import { Reorder } from "framer-motion"
import { SongRow } from "@/shared/ui/song-row"
import { Download, Loader2, Play, Plus, Trash2 } from "lucide-react"
import { useState } from "react"
import { toast } from "react-toastify"

export default function QueuePage() {
    useTitle("Download Queue")
    const queue = useQueueStore((s) => s.queue)
    const remove = useQueueStore((s) => s.remove)
    const clear = useQueueStore((s) => s.clear)
    const reorder = useQueueStore((s) => s.reorder)
    const [playlistInput, setPlaylistInput] = useState("")
    const setPlaylist = usePlayerStore((s) => s.setPlaylist)

    const { playlists, addSongsBulk, createPlaylist, isAddingBulk, isCreating } = usePlaylists()

    // Dialog state
    const [isClearDialogOpen, setIsClearDialogOpen] = useState(false)

    const handlePlay = (index: number) => {
        setPlaylist(queue, index)
    }

    const handlePlayAll = () => {
        if (queue.length > 0) {
            setPlaylist(queue, 0)
        }
    }

    const handleAddAllToPlaylist = async () => {
        if (!playlistInput || queue.length === 0) return

        try {
            const existing = playlists.find(
                (p) => p.name?.toLowerCase() === playlistInput.toLowerCase(),
            )
            let playlistId = existing?.id

            if (!playlistId) {
                const newPlaylist = await createPlaylist({ name: playlistInput })
                playlistId = newPlaylist.id
            }

            await addSongsBulk({ playlistId: playlistId!, songs: queue })

            toast.success(`Added ${queue.length} songs to ${playlistInput}`)
            setPlaylistInput("")
        } catch {
            toast.error(MESSAGES.ADD_SONGS_TO_PLAYLIST_FAILED)
        }
    }

    if (queue.length === 0) {
        return (
            <div className='flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center'>
                <div className='bg-ink-100 rounded-full p-6 dark:bg-white/5'>
                    <Trash2 className='text-ink-400 h-12 w-12' />
                </div>
                <div>
                    <h2 className='text-2xl font-bold dark:text-white'>Your queue is empty</h2>
                    <p className='text-ink-500'>
                        Add some songs from the search or playlists to get started.
                    </p>
                </div>
            </div>
        )
    }

    const isPlaylistActionLoading = isAddingBulk || isCreating

    return (
        <div className='mx-auto w-full max-w-4xl px-4 py-10'>
            <div className='mb-8 flex flex-wrap items-center justify-between gap-4'>
                <h1 className='text-3xl font-bold dark:text-white'>Download Queue</h1>

                <div className='flex items-center gap-3'>
                    <button
                        type='button'
                        onClick={handlePlayAll}
                        className='bg-primary-hover hover:bg-primary-active focus-visible:ring-ring flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold text-white transition-colors focus-visible:ring-2 focus-visible:outline-none'
                    >
                        <Play className='h-4 w-4 fill-current' />
                        Play All
                    </button>

                    <div className='flex items-center gap-2 border-x px-3 dark:border-white/10'>
                        <PlaylistSelector
                            playlists={playlists}
                            value={playlistInput}
                            onChange={setPlaylistInput}
                            className='w-48'
                        />
                        <button
                            type='button'
                            onClick={handleAddAllToPlaylist}
                            disabled={!playlistInput || isPlaylistActionLoading}
                            className='flex min-w-25 cursor-pointer items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-emerald-700 disabled:opacity-50'
                        >
                            {isPlaylistActionLoading ? (
                                <Loader2 className='h-4 w-4 animate-spin' />
                            ) : (
                                <Plus className='h-4 w-4' />
                            )}
                            <span>Add All</span>
                        </button>
                    </div>

                    <button
                        type='button'
                        onClick={() => setIsClearDialogOpen(true)}
                        className='text-primary hover:text-primary-hover cursor-pointer text-sm font-medium'
                    >
                        Clear All
                    </button>
                </div>
            </div>

            <Reorder.Group
                axis='y'
                values={queue}
                onReorder={reorder}
                className='flex flex-col gap-4'
            >
                {queue.map((song, index) => (
                    <SongRow
                        key={song.id}
                        song={song}
                        reorderValue={song}
                        onPlay={() => handlePlay(index)}
                        actions={[
                            {
                                label: "Download Now",
                                icon: Download,
                                onClick: () => void downloadSong(song.id),
                            },
                            {
                                label: "Remove from Queue",
                                icon: Trash2,
                                onClick: () => remove(song.id),
                            },
                        ]}
                    />
                ))}
            </Reorder.Group>

            <ConfirmDialog
                isOpen={isClearDialogOpen}
                title='Clear Queue'
                message='Are you sure you want to remove all items from your download queue?'
                confirmText='Clear All'
                onConfirm={clear}
                onCancel={() => setIsClearDialogOpen(false)}
                type='danger'
            />
        </div>
    )
}
