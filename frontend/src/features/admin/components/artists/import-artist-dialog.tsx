import { AdminThumb } from "@/features/admin/components/admin-thumb"
import { AdminSearchInput } from "@/features/admin/components/common/admin-search-input"
import { useImportYouTubeArtist, useYouTubeArtists, type YouTubeArtist } from "@/features/artists"
import { useDebounce } from "@/shared/hooks/use-debounce"
import { Dialog } from "@/shared/ui/dialog"
import { Spinner } from "@/shared/ui/spinner"
import { useState } from "react"
import { toast } from "react-toastify"

export function ImportArtistDialog({ onClose }: { onClose: () => void }) {
    const [query, setQuery] = useState("")
    const debounced = useDebounce(query, 300)
    const [importingId, setImportingId] = useState<string | null>(null)
    const results = useYouTubeArtists(debounced, true)
    const importYouTube = useImportYouTubeArtist()
    const items = results.data?.items ?? []

    const handleImport = async (artist: YouTubeArtist) => {
        setImportingId(artist.channel_id)
        try {
            await importYouTube.mutateAsync({
                channel_id: artist.channel_id,
                name: artist.name,
                thumbnail: artist.thumbnail || null,
            })
            toast.success(`Imported "${artist.name}"`)
            onClose()
        } catch {
            toast.error("Failed to import artist")
        } finally {
            setImportingId(null)
        }
    }

    return (
        <Dialog
            open
            onOpenChange={(open) => !open && onClose()}
            title='Import artist from YouTube'
            className='flex max-h-[85vh] max-w-lg flex-col'
        >
            <AdminSearchInput
                value={query}
                onChange={setQuery}
                placeholder='Search YouTube channels...'
                className='mb-4'
            />
            <div className='-mx-6 overflow-y-auto px-6'>
                {results.isLoading ? (
                    <div className='flex justify-center py-8'>
                        <Spinner size='lg' />
                    </div>
                ) : !debounced ? (
                    <p className='text-fg-muted py-8 text-center text-sm'>
                        Search to find artists and import their channels
                    </p>
                ) : items.length === 0 ? (
                    <p className='text-fg-muted py-8 text-center text-sm'>
                        No artists found for "{debounced}"
                    </p>
                ) : (
                    <ul className='flex flex-col gap-2'>
                        {items.map((artist) => (
                            <li
                                key={artist.channel_id}
                                className='border-ink-200 flex items-center gap-3 rounded-xl border p-2.5 dark:border-white/10'
                            >
                                <AdminThumb
                                    src={artist.thumbnail}
                                    alt={artist.name}
                                    className='h-11 w-11 rounded-lg'
                                />
                                <div className='min-w-0 flex-1'>
                                    <p className='truncate text-sm font-semibold dark:text-white'>
                                        {artist.name}
                                    </p>
                                    <p className='text-fg-muted text-xs'>
                                        {artist.is_in_library
                                            ? "Already in library"
                                            : `${artist.subscribers?.toLocaleString() ?? "?"} subscribers`}
                                    </p>
                                </div>
                                <button
                                    type='button'
                                    onClick={() => void handleImport(artist)}
                                    disabled={importingId === artist.channel_id}
                                    aria-label={`Import ${artist.name}`}
                                    className='bg-primary-hover hover:bg-primary-active focus-visible:ring-ring flex cursor-pointer items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold text-white transition-colors focus-visible:ring-2 focus-visible:outline-none disabled:opacity-50'
                                >
                                    {importingId === artist.channel_id && (
                                        <Spinner size='sm' className='h-3 w-3 text-white' />
                                    )}
                                    Import
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </Dialog>
    )
}
