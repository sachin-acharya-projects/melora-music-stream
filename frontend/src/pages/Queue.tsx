import ConfirmationDialog from "@/components/ui/confirmation-dialog/confirmation-dialog"
import PlaylistSelector from "@/components/ui/playlist-selector/playlist-selector"
import { usePlayerStore } from "@/hooks/usePlayer"
import { usePlaylists } from "@/hooks/usePlaylists"
import { useQueueStore } from "@/hooks/useQueue"
import { useTitle } from "@/hooks/useTitle"
import { formatDuration } from "@/lib/utils"
import { openDownload } from "@/utils/download"
import { MESSAGES } from "@/utils/messages"
import { Reorder } from "framer-motion"
import { Download, GripVertical, Loader2, Play, Plus, Trash2 } from "lucide-react"
import { useState } from "react"
import { toast } from "react-toastify"

export default function Queue() {
    useTitle("Download Queue")
    const { queue, remove, clear, reorder } = useQueueStore()
    const [playlistInput, setPlaylistInput] = useState("")
    const setPlaylist = usePlayerStore((s) => s.setPlaylist)

    const { playlists, addSongsBulk, createPlaylist, isAddingBulk, isCreating } = usePlaylists()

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

    const handleDownload = (id: string) => {
        openDownload(id)
    }

    if (queue.length === 0) {
        return (
            <div className='flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center'>
                <span className='bg-primary-soft text-primary flex h-16 w-16 items-center justify-center rounded-full'>
                    <Trash2 className='h-8 w-8' aria-hidden />
                </span>
                <div>
                    <h2 className='text-foreground text-2xl font-bold tracking-tight'>
                        Your queue is empty
                    </h2>
                    <p className='text-muted-foreground mt-1 text-sm'>
                        Add some songs from the search or playlists to get started.
                    </p>
                </div>
            </div>
        )
    }

    const isPlaylistActionLoading = isAddingBulk || isCreating

    return (
        <div className='max-w-wide mx-auto w-full px-4 pt-4 pb-40'>
            <div className='mb-8 flex flex-wrap items-center justify-between gap-4'>
                <h1 className='text-foreground text-3xl font-bold tracking-tight'>
                    Download Queue
                </h1>

                <div className='flex flex-wrap items-center gap-3'>
                    <button
                        type='button'
                        onClick={handlePlayAll}
                        className='bg-primary text-primary-foreground hover:bg-primary-hover flex cursor-pointer items-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-colors duration-[150ms]'
                    >
                        <Play className='h-4 w-4 fill-current' aria-hidden />
                        Play All
                    </button>

                    <div className='border-border flex items-center gap-2 border-x px-3'>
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
                            className='border-border bg-surface-2 text-foreground hover:bg-surface-3 flex min-w-25 cursor-pointer items-center justify-center gap-2 rounded-md border px-4 py-2 text-sm font-medium transition-colors duration-[150ms] disabled:cursor-not-allowed disabled:opacity-50'
                        >
                            {isPlaylistActionLoading ? (
                                <Loader2 className='h-4 w-4 animate-spin' aria-hidden />
                            ) : (
                                <Plus className='h-4 w-4' aria-hidden />
                            )}
                            <span>Add All</span>
                        </button>
                    </div>

                    <button
                        type='button'
                        onClick={() => setIsClearDialogOpen(true)}
                        className='text-destructive cursor-pointer text-sm font-medium transition-opacity duration-[150ms] hover:opacity-80'
                    >
                        Clear All
                    </button>
                </div>
            </div>

            <Reorder.Group
                axis='y'
                values={queue}
                onReorder={reorder}
                className='flex flex-col gap-3'
            >
                {queue.map((song, index) => (
                    <Reorder.Item
                        key={song.id}
                        value={song}
                        className='border-border bg-card group flex items-center gap-4 rounded-lg border p-3 transition-shadow select-none hover:shadow-md'
                    >
                        <div
                            className='text-muted-foreground cursor-grab p-1 active:cursor-grabbing'
                            aria-hidden
                        >
                            <GripVertical className='h-5 w-5' />
                        </div>

                        <div className='relative h-20 w-36 shrink-0 overflow-hidden rounded-md'>
                            <img
                                src={song.thumbnail}
                                alt={song.title}
                                loading='lazy'
                                decoding='async'
                                referrerPolicy='no-referrer'
                                className='h-full w-full object-cover'
                            />
                            <div className='absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-hover:opacity-100 max-md:opacity-100'>
                                <button
                                    type='button'
                                    onClick={() => handlePlay(index)}
                                    aria-label={`Play ${song.title}`}
                                    className='bg-primary text-primary-foreground cursor-pointer rounded-full p-2 transition-transform hover:scale-110'
                                >
                                    <Play className='h-5 w-5 fill-current' aria-hidden />
                                </button>
                            </div>
                            <span className='absolute right-1 bottom-1 rounded bg-black/80 px-1.5 py-0.5 text-[10px] text-white'>
                                {formatDuration(song.duration)}
                            </span>
                        </div>

                        <div className='flex flex-1 flex-col justify-center overflow-hidden'>
                            <h3 className='text-foreground truncate font-semibold'>{song.title}</h3>
                            <p className='text-muted-foreground text-sm'>{song.uploader}</p>
                        </div>

                        <div className='flex items-center gap-2'>
                            <button
                                type='button'
                                onClick={() => handleDownload(song.id)}
                                aria-label='Download now'
                                className='text-muted-foreground hover:bg-surface-2 hover:text-foreground cursor-pointer rounded-md p-2 transition-colors duration-[150ms]'
                            >
                                <Download className='h-5 w-5' aria-hidden />
                            </button>

                            <button
                                type='button'
                                onClick={() => remove(song.id)}
                                aria-label='Remove from queue'
                                className='text-muted-foreground hover:border-destructive hover:text-destructive cursor-pointer rounded-md border border-transparent p-2 transition-colors duration-[150ms]'
                            >
                                <Trash2 className='h-5 w-5' aria-hidden />
                            </button>
                        </div>
                    </Reorder.Item>
                ))}
            </Reorder.Group>

            <ConfirmationDialog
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
