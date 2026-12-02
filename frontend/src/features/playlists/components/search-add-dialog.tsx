import { searchApi } from "@/features/search"
import { PlaylistSelector } from "@/features/playlists/components/playlist-selector"
import { usePlaylists } from "@/features/playlists/hooks/use-playlists"
import type { Playlist, Song } from "@/shared/types"
import { MESSAGES } from "@/shared/lib/messages"
import { Dialog } from "@/shared/ui/dialog"
import { SearchAddResults } from "@/features/playlists/components/search-add-results"
import { Import, Loader2, Search } from "lucide-react"
import { useState } from "react"
import { toast } from "react-toastify"

export function SearchAddDialog({
    playlists,
    lockedTargetId,
    onClose,
    onSwitchToImport,
}: {
    playlists: Playlist[]
    lockedTargetId?: string
    onClose: () => void
    onSwitchToImport?: () => void
}) {
    const { addSongsBulk, isAddingBulk, createPlaylist, isCreating } = usePlaylists()
    const lockedPlaylist = lockedTargetId
        ? playlists.find((p) => p.id === lockedTargetId)
        : undefined
    const [targetName, setTargetName] = useState(lockedPlaylist?.name ?? "")
    const [query, setQuery] = useState("")
    const [results, setResults] = useState<Song[]>([])
    const [isSearching, setIsSearching] = useState(false)
    const [searchError, setSearchError] = useState(false)
    const [addedIds, setAddedIds] = useState<Set<string>>(new Set())

    const hasTarget = !!lockedTargetId || targetName.trim().length > 0

    const resolveTarget = async (): Promise<{ id: string; name: string } | null> => {
        if (lockedTargetId) {
            return { id: lockedTargetId, name: lockedPlaylist?.name ?? "playlist" }
        }
        const trimmed = targetName.trim()
        if (!trimmed) return null
        const existing = playlists.find((p) => p.name.toLowerCase() === trimmed.toLowerCase())
        if (existing) return { id: existing.id, name: existing.name }
        const created = await createPlaylist({ name: trimmed })
        return { id: created.id, name: created.name }
    }

    const handleSearch = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!query.trim()) return
        setIsSearching(true)
        setSearchError(false)
        try {
            const { songs } = await searchApi.search(query.trim())
            setResults(songs)
        } catch {
            setSearchError(true)
            setResults([])
        } finally {
            setIsSearching(false)
        }
    }

    const handleAdd = async (song: Song) => {
        const target = await resolveTarget()
        if (!target) return
        try {
            await addSongsBulk({ playlistId: target.id, songs: [song] })
            setAddedIds((prev) => new Set(prev).add(song.id))
            toast.success(`Added to ${target.name}`)
        } catch {
            toast.error("Failed to add song")
        }
    }

    const handleAddAll = async () => {
        const target = await resolveTarget()
        if (!target || results.length === 0) return
        try {
            await addSongsBulk({ playlistId: target.id, songs: results })
            setAddedIds(new Set(results.map((r) => r.id)))
            toast.success(`Added ${results.length} songs`)
        } catch {
            toast.error(MESSAGES.ADD_SONGS_FAILED)
        }
    }

    return (
        <Dialog
            open
            onOpenChange={(open) => !open && onClose()}
            title='Search & Add'
            className='dark:bg-card flex max-h-[85vh] max-w-xl flex-col shadow-xl'
        >
            <div className='mb-4 flex flex-col gap-1.5'>
                <span className='text-sm font-medium text-gray-700 dark:text-gray-300'>
                    {lockedTargetId ? "Adding to" : "Add to playlist"}
                </span>
                {lockedTargetId ? (
                    <input
                        type='text'
                        aria-label='Target playlist'
                        value={lockedPlaylist?.name ?? ""}
                        disabled
                        className='h-11 w-full cursor-default rounded-lg border bg-gray-50 px-3 text-sm opacity-60 dark:border-white/5 dark:bg-black dark:text-white'
                    />
                ) : (
                    <PlaylistSelector
                        playlists={playlists}
                        value={targetName}
                        onChange={setTargetName}
                        placeholder='Select or type a playlist name...'
                        className='w-full'
                    />
                )}
                {!lockedTargetId && isCreating && (
                    <p className='flex items-center gap-1.5 text-xs text-gray-500'>
                        <Loader2 className='h-3 w-3 animate-spin' /> Creating a new playlist…
                    </p>
                )}
            </div>

            <form onSubmit={handleSearch} className='mb-4 flex gap-2'>
                <input
                    type='text'
                    aria-label='Search songs'
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder='Search for songs, artists...'
                    className='h-11 w-full rounded-lg border bg-gray-50 px-3 text-sm dark:border-white/5 dark:bg-black dark:text-white'
                />
                <button
                    type='submit'
                    disabled={isSearching}
                    className='flex h-11 shrink-0 cursor-pointer items-center gap-2 rounded-lg bg-red-600 px-4 text-sm font-medium text-white transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50'
                >
                    {isSearching ? (
                        <Loader2 className='h-4 w-4 animate-spin' />
                    ) : (
                        <Search className='h-4 w-4' />
                    )}
                    Search
                </button>
            </form>

            <div className='flex-1 overflow-y-auto'>
                {searchError && (
                    <p className='py-8 text-center text-sm text-red-500'>
                        Search failed. Please try again.
                    </p>
                )}

                {!isSearching && !searchError && results.length === 0 && (
                    <p className='py-8 text-center text-sm text-gray-400'>
                        {query
                            ? "No results found. Try a different search."
                            : "Search the catalog, then add songs to a playlist."}
                    </p>
                )}

                {results.length > 0 && (
                    <SearchAddResults
                        results={results}
                        addedIds={addedIds}
                        addDisabled={isAddingBulk || isCreating || !hasTarget}
                        addAllDisabled={isAddingBulk || !hasTarget}
                        onAdd={handleAdd}
                        onAddAll={handleAddAll}
                    />
                )}
            </div>

            {onSwitchToImport && (
                <button
                    type='button'
                    onClick={onSwitchToImport}
                    className='mt-4 flex cursor-pointer items-center justify-center gap-2 self-center border-t pt-4 text-sm font-medium text-gray-500 transition-colors hover:text-red-600 dark:text-gray-400 dark:hover:text-red-400'
                >
                    <Import className='h-4 w-4' /> Import from YouTube instead
                </button>
            )}
        </Dialog>
    )
}

/** @deprecated Use SearchAddDialog. */
export const SearchAddModal = SearchAddDialog
