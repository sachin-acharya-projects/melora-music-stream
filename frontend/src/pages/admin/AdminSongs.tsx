import AdminLayout from "@/components/admin/admin-layout"
import AdminModal from "@/components/admin/admin-modal"
import AdminThumb from "@/components/admin/admin-thumb"
import ConfirmationDialog from "@/components/ui/confirmation-dialog/confirmation-dialog"
import {
    useAdminPlaylistImport,
    useAdminSongActions,
    useAdminSongImport,
    useAdminSongs,
} from "@/hooks/useAdmin"
import { type AdminSong } from "@/types"
import { formatDuration } from "@/lib/utils"
import {
    ChevronLeft,
    ChevronRight,
    EyeOff,
    ListMusic,
    Loader2,
    Pencil,
    PlayCircle,
    Plus,
    Search,
    Star,
    Trash2,
} from "lucide-react"
import { useEffect, useState } from "react"
import { toast } from "react-toastify"

const PAGE_SIZE = 50

const PUBLISHED_TABS: { value: "all" | "published" | "hidden"; label: string }[] = [
    { value: "all", label: "All" },
    { value: "published", label: "Published" },
    { value: "hidden", label: "Hidden" },
]

export default function AdminSongs() {
    const [query, setQuery] = useState("")
    const [debouncedQuery, setDebouncedQuery] = useState("")
    const [published, setPublished] = useState<"all" | "published" | "hidden">("all")
    const [page, setPage] = useState(1)

    const [importOpen, setImportOpen] = useState(false)
    const [playlistImportOpen, setPlaylistImportOpen] = useState(false)
    const [editing, setEditing] = useState<AdminSong | null>(null)
    const [deleting, setDeleting] = useState<AdminSong | null>(null)

    useEffect(() => {
        const timer = setTimeout(() => setDebouncedQuery(query), 250)
        return () => clearTimeout(timer)
    }, [query])

    const songs = useAdminSongs({
        search: debouncedQuery || undefined,
        published: published === "all" ? undefined : published === "published",
        page,
        page_size: PAGE_SIZE,
    })
    const actions = useAdminSongActions()

    const totalPages = Math.max(1, Math.ceil((songs.data?.total ?? 0) / PAGE_SIZE))

    const handleToggleFeature = async (song: AdminSong) => {
        await actions.featureSong.mutateAsync({ id: song.id, featured: !song.is_featured })
    }

    const handleTogglePublished = async (song: AdminSong) => {
        await actions.publishSong.mutateAsync({ id: song.id, published: !song.is_published })
    }

    const handlePlay = (song: AdminSong) => {
        window.open(`https://www.youtube.com/watch?v=${song.id}`, "_blank", "noopener,noreferrer")
    }

    return (
        <AdminLayout>
            <div className='mb-6 flex flex-wrap items-center justify-between gap-4'>
                <div>
                    <h1 className='text-foreground text-3xl font-bold'>
                        Songs <span className='text-primary'>Manager</span>
                    </h1>
                    <p className='text-muted-foreground mt-1 text-sm'>
                        Import, curate and edit the song catalog
                    </p>
                </div>
                <div className='flex items-center gap-2'>
                    <button
                        onClick={() => setPlaylistImportOpen(true)}
                        className='border-border bg-card text-foreground hover:border-primary/40 focus-visible:outline-ring flex cursor-pointer items-center gap-2 rounded-md border px-4 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2'
                    >
                        <ListMusic className='h-4 w-4' />
                        Import playlist
                    </button>
                    <button
                        onClick={() => setImportOpen(true)}
                        className='bg-primary text-primary-foreground focus-visible:outline-ring hover:bg-primary-hover flex cursor-pointer items-center gap-2 rounded-md px-4 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2'
                    >
                        <Plus className='h-4 w-4' />
                        Import song
                    </button>
                </div>
            </div>

            <div className='mb-4 flex flex-wrap items-center gap-3'>
                <div className='relative'>
                    <Search className='text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2' />
                    <input
                        type='text'
                        value={query}
                        onChange={(e) => {
                            setQuery(e.target.value)
                            setPage(1)
                        }}
                        placeholder='Search title or uploader...'
                        className='border-border bg-card text-foreground placeholder:text-muted-foreground focus-visible:border-primary focus-visible:outline-ring h-11 w-64 rounded-md border pr-4 pl-10 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2'
                    />
                </div>
                <div className='bg-card border-border flex items-center gap-1 rounded-xl border p-1'>
                    {PUBLISHED_TABS.map((tab) => (
                        <button
                            key={tab.value}
                            onClick={() => {
                                setPublished(tab.value)
                                setPage(1)
                            }}
                            className={`cursor-pointer rounded-lg px-3 py-1.5 text-sm font-medium transition-all ${
                                published === tab.value
                                    ? "bg-primary text-primary-foreground"
                                    : "text-muted-foreground hover:text-primary"
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>
            </div>

            {songs.isLoading ? (
                <div className='flex justify-center pt-20'>
                    <Loader2 className='text-primary h-12 w-12 animate-spin' />
                </div>
            ) : (songs.data?.items ?? []).length === 0 ? (
                <div className='bg-card border-border flex flex-col items-center gap-4 rounded-2xl border py-16 text-center'>
                    <span className='bg-primary-soft flex h-16 w-16 items-center justify-center rounded-full'>
                        <ListMusic className='text-primary h-7 w-7' />
                    </span>
                    <p className='text-muted-foreground text-sm'>
                        {debouncedQuery
                            ? `Nothing matched "${debouncedQuery}"`
                            : "No songs in the catalog yet"}
                    </p>
                </div>
            ) : (
                <>
                    <div className='bg-card border-border overflow-hidden rounded-2xl border'>
                        <div className='border-border flex items-center justify-between border-b px-4 py-3'>
                            <span className='text-muted-foreground text-sm'>
                                {songs.data?.total ?? 0} song
                                {(songs.data?.total ?? 0) === 1 ? "" : "s"}
                            </span>
                        </div>
                        <div className='divide-border divide-y'>
                            {(songs.data?.items ?? []).map((song) => (
                                <div
                                    key={song.id}
                                    className='hover:bg-surface-2 flex flex-wrap items-center gap-4 px-4 py-3 transition-colors'
                                >
                                    <AdminThumb
                                        src={song.thumbnail}
                                        alt={song.title}
                                        variant='song'
                                        className='h-12 w-20 rounded-xl'
                                    />
                                    <div className='min-w-0 flex-1'>
                                        <div className='flex items-center gap-2'>
                                            <p className='text-foreground truncate font-semibold'>
                                                {song.title}
                                            </p>
                                            {song.is_featured && (
                                                <span className='bg-primary-soft text-primary flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium'>
                                                    <Star className='h-3 w-3' />
                                                    Featured
                                                </span>
                                            )}
                                            {song.is_published ? (
                                                <span className='rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-400 text-emerald-600 dark:bg-emerald-950'>
                                                    Published
                                                </span>
                                            ) : (
                                                <span className='flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-600 dark:bg-amber-950 dark:text-amber-400'>
                                                    <EyeOff className='h-3 w-3' />
                                                    Hidden
                                                </span>
                                            )}
                                        </div>
                                        <p className='text-muted-foreground truncate text-sm'>
                                            {song.uploader} · {formatDuration(song.duration)}
                                        </p>
                                    </div>
                                    <div className='flex items-center gap-1'>
                                        <button
                                            onClick={() => handlePlay(song)}
                                            className='hover:bg-surface-3 focus-visible:outline-ring text-muted-foreground bg-surface-2 hover:text-primary flex h-9 cursor-pointer items-center justify-center rounded-md px-2.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2'
                                            title='Open on YouTube'
                                        >
                                            <PlayCircle className='h-4 w-4' />
                                        </button>
                                        <button
                                            onClick={() => handleToggleFeature(song)}
                                            disabled={actions.featureSong.isPending}
                                            className={`flex h-9 cursor-pointer items-center gap-1 rounded-lg px-2.5 text-sm font-medium transition-colors disabled:opacity-50 ${
                                                song.is_featured
                                                    ? "bg-primary text-primary-foreground"
                                                    : "bg-surface-2 text-muted-foreground hover:bg-primary-soft hover:text-primary"
                                            }`}
                                            title={song.is_featured ? "Unfeature" : "Feature"}
                                        >
                                            <Star className='h-4 w-4' />
                                        </button>
                                        <button
                                            onClick={() => handleTogglePublished(song)}
                                            disabled={actions.publishSong.isPending}
                                            className={`flex h-9 cursor-pointer items-center gap-1 rounded-lg px-2.5 text-sm font-medium transition-colors disabled:opacity-50 ${
                                                song.is_published
                                                    ? "bg-surface-2 text-muted-foreground hover:text-amber-600"
                                                    : "bg-emerald-600 text-white"
                                            }`}
                                            title={song.is_published ? "Hide" : "Publish"}
                                        >
                                            {song.is_published ? (
                                                <EyeOff className='h-4 w-4' />
                                            ) : (
                                                <span className='text-sm'>Publish</span>
                                            )}
                                        </button>
                                        <button
                                            onClick={() => setEditing(song)}
                                            className='hover:bg-surface-3 focus-visible:outline-ring text-muted-foreground bg-surface-2 hover:text-primary flex h-9 cursor-pointer items-center justify-center rounded-md px-2.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2'
                                            title='Edit'
                                        >
                                            <Pencil className='h-4 w-4' />
                                        </button>
                                        <button
                                            onClick={() => setDeleting(song)}
                                            className='hover:bg-surface-3 focus-visible:outline-ring text-muted-foreground bg-surface-2 hover:text-primary flex h-9 cursor-pointer items-center justify-center rounded-md px-2.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2'
                                            title='Delete'
                                        >
                                            <Trash2 className='h-4 w-4' />
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className='mt-6 flex items-center justify-center gap-3'>
                        <button
                            onClick={() => setPage((p) => Math.max(1, p - 1))}
                            disabled={page <= 1}
                            className='border-border bg-card text-foreground hover:border-primary/40 focus-visible:outline-ring flex h-10 cursor-pointer items-center gap-1 rounded-md border px-4 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-40'
                        >
                            <ChevronLeft className='h-4 w-4' />
                            Previous
                        </button>
                        <span className='text-muted-foreground text-sm'>
                            Page {page} of {totalPages}
                        </span>
                        <button
                            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                            disabled={page >= totalPages}
                            className='border-border bg-card text-foreground hover:border-primary/40 focus-visible:outline-ring flex h-10 cursor-pointer items-center gap-1 rounded-md border px-4 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-40'
                        >
                            Next
                            <ChevronRight className='h-4 w-4' />
                        </button>
                    </div>
                </>
            )}

            {importOpen && <ImportSongModal onClose={() => setImportOpen(false)} />}
            {playlistImportOpen && (
                <ImportPlaylistModal onClose={() => setPlaylistImportOpen(false)} />
            )}
            {editing && <EditSongModal song={editing} onClose={() => setEditing(null)} />}
            <ConfirmationDialog
                isOpen={!!deleting}
                title={`Delete "${deleting?.title}"?`}
                message='This permanently removes the song from the catalog. This cannot be undone.'
                confirmText='Delete'
                onConfirm={() => {
                    if (deleting) actions.deleteSong.mutate(deleting.id)
                }}
                onCancel={() => setDeleting(null)}
            />
        </AdminLayout>
    )
}

// ------------------------------------------------------------------ #
// Direct song import modal
// ------------------------------------------------------------------ #
function ImportSongModal({ onClose }: { onClose: () => void }) {
    const [url, setUrl] = useState("")
    const importSong = useAdminSongImport()

    const handleSubmit = async () => {
        if (!url.trim()) {
            toast.error("Enter a YouTube video ID or URL")
            return
        }
        await importSong.mutateAsync(url.trim())
        onClose()
    }

    return (
        <AdminModal isOpen title='Import a song' onClose={onClose}>
            <p className='text-muted-foreground mb-3 text-sm'>
                Paste a YouTube video URL or a raw video ID.
            </p>
            <input
                type='text'
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder='https://www.youtube.com/watch?v=...'
                autoFocus
                className='border-border bg-card text-foreground focus-visible:border-primary focus-visible:outline-ring mb-4 h-11 w-full rounded-md border px-3 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2'
            />
            <div className='flex justify-end gap-3'>
                <button
                    onClick={onClose}
                    className='hover:bg-surface-2 text-muted-foreground cursor-pointer rounded-md px-4 py-2 text-sm font-medium transition-colors'
                >
                    Cancel
                </button>
                <button
                    onClick={handleSubmit}
                    disabled={importSong.isPending}
                    className='bg-primary text-primary-foreground focus-visible:outline-ring flex cursor-pointer items-center gap-2 rounded-md px-6 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-wait disabled:opacity-60'
                >
                    {importSong.isPending && <Loader2 className='h-4 w-4 animate-spin' />}
                    Import
                </button>
            </div>
        </AdminModal>
    )
}

// ------------------------------------------------------------------ #
// Playlist import modal
// ------------------------------------------------------------------ #
function ImportPlaylistModal({ onClose }: { onClose: () => void }) {
    const [url, setUrl] = useState("")
    const importPlaylist = useAdminPlaylistImport()

    const handleSubmit = async () => {
        if (!url.trim()) {
            toast.error("Enter a YouTube playlist URL")
            return
        }
        await importPlaylist.mutateAsync(url.trim())
        onClose()
    }

    return (
        <AdminModal isOpen title='Import playlist into the catalog' onClose={onClose}>
            <p className='text-muted-foreground mb-3 text-sm'>
                Every song in the playlist is added to the catalog. Songs already in the library are
                skipped.
            </p>
            <input
                type='text'
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder='https://www.youtube.com/playlist?list=...'
                autoFocus
                className='border-border bg-card text-foreground focus-visible:border-primary focus-visible:outline-ring mb-4 h-11 w-full rounded-md border px-3 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2'
            />
            <div className='flex justify-end gap-3'>
                <button
                    onClick={onClose}
                    className='hover:bg-surface-2 text-muted-foreground cursor-pointer rounded-md px-4 py-2 text-sm font-medium transition-colors'
                >
                    Cancel
                </button>
                <button
                    onClick={handleSubmit}
                    disabled={importPlaylist.isPending}
                    className='bg-primary text-primary-foreground focus-visible:outline-ring flex cursor-pointer items-center gap-2 rounded-md px-6 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-wait disabled:opacity-60'
                >
                    {importPlaylist.isPending && <Loader2 className='h-4 w-4 animate-spin' />}
                    Import playlist
                </button>
            </div>
        </AdminModal>
    )
}

// ------------------------------------------------------------------ #
// Edit song modal
// ------------------------------------------------------------------ #
function EditSongModal({ song, onClose }: { song: AdminSong; onClose: () => void }) {
    const [title, setTitle] = useState(song.title)
    const [uploader, setUploader] = useState(song.uploader)
    const [thumbnail, setThumbnail] = useState(song.thumbnail ?? "")
    const { updateSong } = useAdminSongActions()

    const handleSave = async () => {
        await updateSong.mutateAsync({
            id: song.id,
            update: {
                title: title.trim() || undefined,
                uploader: uploader.trim() || undefined,
                thumbnail: thumbnail.trim() || undefined,
            },
        })
        onClose()
    }

    return (
        <AdminModal isOpen title={`Edit "${song.title}"`} onClose={onClose}>
            <div className='flex flex-col gap-4'>
                <label className='flex flex-col gap-1.5 text-sm'>
                    <span className='text-foreground font-medium'>Title</span>
                    <input
                        type='text'
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        className='border-border bg-card text-foreground focus-visible:border-primary focus-visible:outline-ring h-11 rounded-md border px-3 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2'
                    />
                </label>
                <label className='flex flex-col gap-1.5 text-sm'>
                    <span className='text-foreground font-medium'>Uploader</span>
                    <input
                        type='text'
                        value={uploader}
                        onChange={(e) => setUploader(e.target.value)}
                        className='border-border bg-card text-foreground focus-visible:border-primary focus-visible:outline-ring h-11 rounded-md border px-3 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2'
                    />
                </label>
                <label className='flex flex-col gap-1.5 text-sm'>
                    <span className='text-foreground font-medium'>Thumbnail URL</span>
                    <input
                        type='text'
                        value={thumbnail}
                        onChange={(e) => setThumbnail(e.target.value)}
                        className='border-border bg-card text-foreground focus-visible:border-primary focus-visible:outline-ring h-11 rounded-md border px-3 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2'
                    />
                </label>
                <div className='mt-2 flex justify-end gap-3'>
                    <button
                        onClick={onClose}
                        className='hover:bg-surface-2 text-muted-foreground cursor-pointer rounded-md px-4 py-2 text-sm font-medium transition-colors'
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleSave}
                        disabled={updateSong.isPending}
                        className='bg-primary text-primary-foreground focus-visible:outline-ring flex cursor-pointer items-center gap-2 rounded-md px-6 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-wait disabled:opacity-60'
                    >
                        {updateSong.isPending && <Loader2 className='h-4 w-4 animate-spin' />}
                        Save
                    </button>
                </div>
            </div>
        </AdminModal>
    )
}
