import { ImportProgress } from "@/features/playlists/components/import-progress"
import { PlaylistSelector } from "@/features/playlists/components/playlist-selector"
import { VisibilityToggle } from "@/features/playlists/components/visibility-toggle"
import type { CreatePlaylistMode } from "@/features/playlists/hooks/use-playlist-collection"
import { usePlaylists } from "@/features/playlists/hooks/use-playlists"
import { FIELD, GHOST_BUTTON, PRIMARY_BUTTON } from "@/features/playlists/lib/styles"
import type { Playlist } from "@/shared/types"
import { Dialog } from "@/shared/ui/dialog"
import { Import, Loader2, Plus } from "lucide-react"
import { useId, useState, type FormEvent } from "react"

interface CreatePlaylistDialogProps {
    mode: CreatePlaylistMode
    playlists: Playlist[]
    onModeChange: (mode: CreatePlaylistMode) => void
    onClose: () => void
}

const LABEL = "text-sm font-medium text-ink-700 dark:text-ink-300"

export function CreatePlaylistDialog({
    mode,
    playlists,
    onModeChange,
    onClose,
}: CreatePlaylistDialogProps) {
    const { createPlaylist, isCreating, importPlaylist, isImporting } = usePlaylists()
    const [name, setName] = useState("")
    const [url, setUrl] = useState("")
    const [description, setDescription] = useState("")
    const [visibility, setVisibility] = useState<"private" | "public">("private")
    const urlId = useId()
    const descriptionId = useId()
    const isImport = mode === "import"

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault()
        if (!name) return
        try {
            if (url) {
                const existing = playlists.find((p) => p.name?.toLowerCase() === name.toLowerCase())
                await importPlaylist(existing ? { url, id: existing.id } : { url, name })
            } else {
                await createPlaylist({ name, description: description || undefined, visibility })
            }
            onClose()
        } catch {
            // Error toast is handled by the mutation's onError.
        }
    }

    return (
        <Dialog
            open
            onOpenChange={(open) => !open && onClose()}
            title={isImport ? "Import Playlist" : "New Playlist"}
            className='dark:bg-card max-w-xl shadow-xl'
        >
            {isImporting ? (
                <ImportProgress />
            ) : (
                <form onSubmit={handleSubmit} className='flex flex-col gap-4'>
                    <div className='flex flex-col gap-1.5'>
                        <span className={LABEL}>{isImport ? "Import into" : "Playlist Name"}</span>
                        <PlaylistSelector
                            playlists={playlists}
                            value={name}
                            onChange={setName}
                            showSuggestions={isImport}
                            placeholder={isImport ? "New or existing name" : "e.g. My Chill Mix"}
                        />
                        {isImport && (
                            <p className='text-ink-400 text-xs'>
                                Pick an existing playlist to merge into, or type a new name.
                            </p>
                        )}
                    </div>

                    {isImport ? (
                        <div className='flex flex-col gap-1.5'>
                            <label htmlFor={urlId} className={LABEL}>
                                YouTube URL
                            </label>
                            <input
                                id={urlId}
                                type='text'
                                value={url}
                                onChange={(e) => setUrl(e.target.value)}
                                placeholder='https://www.youtube.com/playlist?list=...'
                                required
                                className={FIELD}
                            />
                        </div>
                    ) : (
                        <>
                            <div className='flex flex-col gap-1.5'>
                                <label htmlFor={descriptionId} className={LABEL}>
                                    Description (optional)
                                </label>
                                <textarea
                                    id={descriptionId}
                                    value={description}
                                    onChange={(e) => setDescription(e.target.value)}
                                    placeholder="What's this playlist about?"
                                    rows={2}
                                    className='bg-ink-50 w-full rounded-lg border px-3 py-2 text-sm dark:border-white/5 dark:bg-black dark:text-white'
                                />
                            </div>
                            <VisibilityToggle visibility={visibility} onChange={setVisibility} />
                            <button
                                type='button'
                                onClick={() => onModeChange("import")}
                                className='text-primary-hover hover:text-primary-active focus-visible:ring-ring flex cursor-pointer items-center gap-2 self-start rounded text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none'
                            >
                                <Import className='h-4 w-4' /> Import from YouTube instead
                            </button>
                        </>
                    )}

                    <div className='flex justify-end gap-2 pt-2'>
                        <button type='button' onClick={onClose} className={GHOST_BUTTON}>
                            Cancel
                        </button>
                        <button
                            type='submit'
                            disabled={isCreating || isImporting}
                            className={PRIMARY_BUTTON}
                        >
                            {isCreating || isImporting ? (
                                <Loader2 className='h-4 w-4 animate-spin' />
                            ) : isImport ? (
                                <Import className='h-4 w-4' />
                            ) : (
                                <Plus className='h-4 w-4' />
                            )}
                            {isImport ? "Import" : "Create"}
                        </button>
                    </div>
                </form>
            )}
        </Dialog>
    )
}
