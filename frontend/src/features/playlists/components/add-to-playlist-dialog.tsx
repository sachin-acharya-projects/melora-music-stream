import { PlaylistSelector } from "@/features/playlists/components/playlist-selector"
import { usePlaylists } from "@/features/playlists/hooks/use-playlists"
import type { Song } from "@/shared/types"
import { Dialog } from "@/shared/ui/dialog"
import { Loader2, Plus } from "lucide-react"
import { useState } from "react"
import { toast } from "react-toastify"

export function AddToPlaylistDialog({ songs, onClose }: { songs: Song[]; onClose: () => void }) {
    const { playlists, createPlaylist, addSongsBulk, isAddingBulk, isCreating } = usePlaylists()
    const [name, setName] = useState("")
    const loading = isAddingBulk || isCreating

    const handleAdd = async () => {
        if (!name) return
        try {
            const existing = playlists.find((p) => p.name?.toLowerCase() === name.toLowerCase())
            let playlistId = existing?.id
            if (!playlistId) {
                const created = await createPlaylist({ name })
                playlistId = created.id
            }
            await addSongsBulk({ playlistId: playlistId!, songs })
            toast.success(
                `Added ${songs.length} ${songs.length === 1 ? "song" : "songs"} to ${name}`,
            )
            onClose()
        } catch {
            toast.error("Failed to add songs to playlist")
        }
    }

    return (
        <Dialog
            open
            onOpenChange={(open) => !open && onClose()}
            title='Add to playlist'
            className='max-h-[85vh] max-w-sm overflow-y-auto'
        >
            <p className='text-ink-500 mb-4 truncate text-sm'>
                {songs.length === 1
                    ? `${songs[0].title} — ${songs[0].uploader}`
                    : `${songs.length} songs to add`}
            </p>
            <PlaylistSelector
                playlists={playlists}
                value={name}
                onChange={setName}
                className='w-full'
            />
            <button
                type='button'
                onClick={handleAdd}
                disabled={!name || loading}
                className='focus-visible:ring-ring mt-4 flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-emerald-700 focus-visible:ring-2 focus-visible:outline-none disabled:opacity-50'
            >
                {loading ? (
                    <Loader2 className='h-4 w-4 animate-spin' />
                ) : (
                    <Plus className='h-4 w-4' />
                )}
                Add to playlist
            </button>
        </Dialog>
    )
}

/** @deprecated Use AddToPlaylistDialog. */
export const AddToPlaylistModal = AddToPlaylistDialog
