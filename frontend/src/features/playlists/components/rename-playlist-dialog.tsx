import { type FormEvent, useState } from "react"

import { FIELD, GHOST_BUTTON, PRIMARY_BUTTON } from "@/features/playlists/lib/styles"
import { Dialog } from "@/shared/ui/dialog"

interface RenamePlaylistDialogProps {
    currentName: string
    onRename: (name: string) => void
    onClose: () => void
}

export function RenamePlaylistDialog({
    currentName,
    onRename,
    onClose,
}: RenamePlaylistDialogProps) {
    const [name, setName] = useState(currentName)

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault()
        if (name) onRename(name)
        onClose()
    }

    return (
        <Dialog
            open
            onOpenChange={(open) => !open && onClose()}
            title='Rename Playlist'
            className='dark:bg-card max-w-sm shadow-xl'
        >
            <form onSubmit={handleSubmit} className='flex flex-col gap-4'>
                <input
                    type='text'
                    aria-label='Playlist name'
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className={FIELD}
                />
                <div className='flex justify-end gap-2'>
                    <button type='button' onClick={onClose} className={GHOST_BUTTON}>
                        Cancel
                    </button>
                    <button type='submit' disabled={!name.trim()} className={PRIMARY_BUTTON}>
                        Save
                    </button>
                </div>
            </form>
        </Dialog>
    )
}
