import { ImportProgress } from "@/features/playlists/components/import-progress"
import { FIELD, GHOST_BUTTON, PRIMARY_BUTTON } from "@/features/playlists/lib/styles"
import { Dialog } from "@/shared/ui/dialog"
import { Import, Loader2 } from "lucide-react"
import { useId, useState, type FormEvent } from "react"

interface ImportIntoPlaylistDialogProps {
    playlistName: string
    isImporting: boolean
    onImport: (url: string) => Promise<unknown>
    onBrowseCatalog: () => void
    onClose: () => void
}

export function ImportIntoPlaylistDialog({
    playlistName,
    isImporting,
    onImport,
    onBrowseCatalog,
    onClose,
}: ImportIntoPlaylistDialogProps) {
    const [url, setUrl] = useState("")
    const inputId = useId()

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault()
        if (!url) return
        try {
            await onImport(url)
            onClose()
        } catch {
            // Error toast is handled by the mutation's onError.
        }
    }

    return (
        <Dialog
            open
            onOpenChange={(open) => !open && onClose()}
            title='Import from YouTube'
            className='dark:bg-card max-w-xl shadow-xl'
        >
            {isImporting ? (
                <ImportProgress />
            ) : (
                <form onSubmit={handleSubmit} className='flex flex-col gap-5'>
                    <div className='flex flex-col gap-2'>
                        <label
                            htmlFor={inputId}
                            className='text-ink-700 dark:text-ink-300 text-sm font-medium'
                        >
                            YouTube URL
                        </label>
                        <input
                            id={inputId}
                            type='text'
                            value={url}
                            onChange={(e) => setUrl(e.target.value)}
                            placeholder='Paste a video or playlist link'
                            required
                            className={FIELD}
                        />
                        <div className='flex flex-col gap-1.5'>
                            <p className='text-ink-400 text-xs'>
                                Adds its songs to &quot;{playlistName}&quot;.
                            </p>
                            <button
                                type='button'
                                onClick={onBrowseCatalog}
                                className='text-ink-500 hover:text-primary dark:text-ink-400 cursor-pointer self-start text-xs font-medium underline-offset-2 transition-colors hover:underline'
                            >
                                Looking for a specific song? Browse the catalog instead.
                            </button>
                        </div>
                    </div>

                    <div className='flex justify-end gap-2'>
                        <button type='button' onClick={onClose} className={GHOST_BUTTON}>
                            Cancel
                        </button>
                        <button type='submit' disabled={isImporting} className={PRIMARY_BUTTON}>
                            {isImporting ? (
                                <Loader2 className='h-4 w-4 animate-spin' />
                            ) : (
                                <Import className='h-4 w-4' />
                            )}
                            Import
                        </button>
                    </div>
                </form>
            )}
        </Dialog>
    )
}
