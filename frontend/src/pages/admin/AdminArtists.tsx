import AdminLayout from "@/components/admin/admin-layout"
import AdminModal from "@/components/admin/admin-modal"
import AdminThumb from "@/components/admin/admin-thumb"
import ConfirmationDialog from "@/components/ui/confirmation-dialog/confirmation-dialog"
import { useAdminArtistActions, useAdminArtists, useBatchImportArtists } from "@/hooks/useAdmin"
import { useImportYouTubeArtist, useYouTubeArtists } from "@/hooks/useArtists"
import { type AdminArtist, type YouTubeArtist } from "@/types"
import {
    ChevronLeft,
    ChevronRight,
    EyeOff,
    Import,
    Loader2,
    Pencil,
    Plus,
    Search,
    Star,
    Trash2,
    Youtube,
} from "lucide-react"
import { useEffect, useState } from "react"
import { toast } from "react-toastify"

const PAGE_SIZE = 50

const SORT_OPTIONS: { value: string; label: string }[] = [
    { value: "created_at:desc", label: "Recently added" },
    { value: "name:asc", label: "Name A–Z" },
    { value: "name:desc", label: "Name Z–A" },
    { value: "follower_count:desc", label: "Most followed" },
    { value: "monthly_listeners:desc", label: "Most listeners" },
    { value: "plays:desc", label: "Most played" },
]

const FILTER_TABS: { value: "all" | "youtube" | "platform"; label: string }[] = [
    { value: "all", label: "All" },
    { value: "youtube", label: "YouTube" },
    { value: "platform", label: "Platform" },
]

const PUBLISHED_TABS: { value: "all" | "published" | "hidden"; label: string }[] = [
    { value: "all", label: "All" },
    { value: "published", label: "Published" },
    { value: "hidden", label: "Hidden" },
]

export default function AdminArtists() {
    const [query, setQuery] = useState("")
    const [debouncedQuery, setDebouncedQuery] = useState("")
    const [source, setSource] = useState<"all" | "youtube" | "platform">("all")
    const [published, setPublished] = useState<"all" | "published" | "hidden">("all")
    const [sort, setSort] = useState("created_at:desc")
    const [page, setPage] = useState(1)

    const [importOpen, setImportOpen] = useState(false)
    const [batchOpen, setBatchOpen] = useState(false)
    const [editing, setEditing] = useState<AdminArtist | null>(null)
    const [deleting, setDeleting] = useState<AdminArtist | null>(null)

    useEffect(() => {
        const timer = setTimeout(() => setDebouncedQuery(query), 250)
        return () => clearTimeout(timer)
    }, [query])

    const [sortBy, order] = sort.split(":") as [
        "created_at" | "name" | "follower_count" | "monthly_listeners" | "plays",
        "asc" | "desc",
    ]

    const artists = useAdminArtists({
        search: debouncedQuery || undefined,
        source: source === "all" ? undefined : source,
        published: published === "all" ? undefined : published === "published",
        sort_by: sortBy,
        order,
        page,
        page_size: PAGE_SIZE,
    })
    const actions = useAdminArtistActions()

    const totalPages = Math.max(1, Math.ceil((artists.data?.total ?? 0) / PAGE_SIZE))

    const handleToggleFeature = async (artist: AdminArtist) => {
        await actions.featureArtist.mutateAsync({ id: artist.id, featured: !artist.is_featured })
    }

    const handleTogglePublished = async (artist: AdminArtist) => {
        await actions.publishArtist.mutateAsync({ id: artist.id, published: !artist.is_published })
    }

    return (
        <AdminLayout>
            <div className='mb-6 flex flex-wrap items-center justify-between gap-4'>
                <div>
                    <h1 className='text-foreground text-3xl font-bold'>
                        Artists <span className='text-primary'>Manager</span>
                    </h1>
                    <p className='text-muted-foreground mt-1 text-sm'>
                        Import, curate and edit the artist catalog
                    </p>
                </div>
                <div className='flex items-center gap-2'>
                    <button
                        onClick={() => setImportOpen(true)}
                        className='bg-primary text-primary-foreground focus-visible:outline-ring hover:bg-primary-hover flex cursor-pointer items-center gap-2 rounded-md px-4 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2'
                    >
                        <Plus className='h-4 w-4' />
                        Import artist
                    </button>
                    <button
                        onClick={() => setBatchOpen(true)}
                        className='border-border bg-card text-foreground hover:border-primary/40 focus-visible:outline-ring flex cursor-pointer items-center gap-2 rounded-md border px-4 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2'
                    >
                        <Import className='h-4 w-4' />
                        Batch import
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
                        placeholder='Search artists...'
                        className='border-border bg-card text-foreground placeholder:text-muted-foreground focus-visible:border-primary focus-visible:outline-ring h-11 w-64 rounded-md border pr-4 pl-10 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2'
                    />
                </div>
                <div className='bg-card border-border flex items-center gap-1 rounded-xl border p-1'>
                    {FILTER_TABS.map((tab) => (
                        <button
                            key={tab.value}
                            onClick={() => {
                                setSource(tab.value)
                                setPage(1)
                            }}
                            className={`cursor-pointer rounded-lg px-3 py-1.5 text-sm font-medium transition-all ${
                                source === tab.value
                                    ? "bg-primary text-primary-foreground"
                                    : "text-muted-foreground hover:text-primary"
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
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
                <select
                    value={sort}
                    onChange={(e) => {
                        setSort(e.target.value)
                        setPage(1)
                    }}
                    className='border-border bg-card text-foreground focus-visible:border-primary focus-visible:outline-ring h-11 cursor-pointer rounded-md border px-3 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2'
                >
                    {SORT_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                            {option.label}
                        </option>
                    ))}
                </select>
            </div>

            {artists.isLoading ? (
                <div className='flex justify-center pt-20'>
                    <Loader2 className='text-primary h-12 w-12 animate-spin' />
                </div>
            ) : (artists.data?.items ?? []).length === 0 ? (
                <div className='bg-card border-border flex flex-col items-center gap-4 rounded-2xl border py-16 text-center'>
                    <span className='bg-primary-soft flex h-16 w-16 items-center justify-center rounded-full'>
                        <Youtube className='text-primary h-7 w-7' />
                    </span>
                    <p className='text-muted-foreground text-sm'>
                        {debouncedQuery
                            ? `Nothing matched "${debouncedQuery}"`
                            : "No artists in the catalog yet"}
                    </p>
                </div>
            ) : (
                <>
                    <div className='bg-card border-border overflow-hidden rounded-2xl border'>
                        <div className='border-border flex items-center justify-between border-b px-4 py-3'>
                            <span className='text-muted-foreground text-sm'>
                                {artists.data?.total ?? 0} artist
                                {(artists.data?.total ?? 0) === 1 ? "" : "s"}
                            </span>
                        </div>
                        <div className='divide-border divide-y'>
                            {(artists.data?.items ?? []).map((artist) => (
                                <div
                                    key={artist.id}
                                    className='hover:bg-surface-2 flex flex-wrap items-center gap-4 px-4 py-3 transition-colors'
                                >
                                    <AdminThumb
                                        src={artist.thumbnail_url}
                                        alt={artist.name}
                                        className='h-12 w-12 rounded-xl'
                                    />
                                    <div className='min-w-0 flex-1'>
                                        <div className='flex items-center gap-2'>
                                            <p className='text-foreground truncate font-semibold'>
                                                {artist.name}
                                            </p>
                                            {artist.is_featured && (
                                                <span className='bg-primary-soft text-primary flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium'>
                                                    <Star className='h-3 w-3' />
                                                    Featured
                                                </span>
                                            )}
                                            {artist.is_published ? (
                                                <span className='rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-400 text-emerald-600 dark:bg-emerald-950'>
                                                    Published
                                                </span>
                                            ) : (
                                                <span className='flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-600 dark:bg-amber-950 dark:text-amber-400'>
                                                    <EyeOff className='h-3 w-3' />
                                                    Hidden
                                                </span>
                                            )}
                                            {artist.is_from_youtube && (
                                                <span className='bg-surface-3 text-muted-foreground flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium'>
                                                    <Youtube className='h-3 w-3' />
                                                    YouTube
                                                </span>
                                            )}
                                        </div>
                                        <p className='text-muted-foreground truncate text-sm'>
                                            {(artist.genres ?? []).join(", ") || "No genres"}
                                        </p>
                                    </div>
                                    <div className='flex items-center gap-1'>
                                        <button
                                            onClick={() => handleToggleFeature(artist)}
                                            disabled={actions.featureArtist.isPending}
                                            className={`flex h-9 cursor-pointer items-center gap-1 rounded-lg px-2.5 text-sm font-medium transition-colors disabled:opacity-50 ${
                                                artist.is_featured
                                                    ? "bg-primary text-primary-foreground"
                                                    : "bg-surface-2 text-muted-foreground hover:bg-primary-soft hover:text-primary"
                                            }`}
                                            title={artist.is_featured ? "Unfeature" : "Feature"}
                                        >
                                            <Star className='h-4 w-4' />
                                        </button>
                                        <button
                                            onClick={() => handleTogglePublished(artist)}
                                            disabled={actions.publishArtist.isPending}
                                            className={`flex h-9 cursor-pointer items-center gap-1 rounded-lg px-2.5 text-sm font-medium transition-colors disabled:opacity-50 ${
                                                artist.is_published
                                                    ? "bg-surface-2 text-muted-foreground hover:text-amber-600"
                                                    : "bg-emerald-600 text-white"
                                            }`}
                                            title={artist.is_published ? "Hide" : "Publish"}
                                        >
                                            {artist.is_published ? (
                                                <EyeOff className='h-4 w-4' />
                                            ) : (
                                                <span className='text-sm'>Publish</span>
                                            )}
                                        </button>
                                        <button
                                            onClick={() => setEditing(artist)}
                                            className='hover:bg-surface-3 focus-visible:outline-ring text-muted-foreground bg-surface-2 hover:text-primary flex h-9 cursor-pointer items-center justify-center rounded-md px-2.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2'
                                            title='Edit'
                                        >
                                            <Pencil className='h-4 w-4' />
                                        </button>
                                        <button
                                            onClick={() => setDeleting(artist)}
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

            {importOpen && <ImportModal onClose={() => setImportOpen(false)} />}
            {batchOpen && (
                <BatchImportModal
                    onClose={() => setBatchOpen(false)}
                    onDone={() => {
                        setBatchOpen(false)
                        setPage(1)
                    }}
                />
            )}
            {editing && <EditArtistModal artist={editing} onClose={() => setEditing(null)} />}
            <ConfirmationDialog
                isOpen={!!deleting}
                title={`Delete ${deleting?.name}?`}
                message='This permanently removes the artist and its relations from the catalog. This cannot be undone.'
                confirmText='Delete'
                onConfirm={() => {
                    if (deleting) actions.deleteArtist.mutate(deleting.id)
                }}
                onCancel={() => setDeleting(null)}
            />
        </AdminLayout>
    )
}

// ------------------------------------------------------------------ #
// Import modal (YouTube search + pick)
// ------------------------------------------------------------------ #
function ImportModal({ onClose }: { onClose: () => void }) {
    const [query, setQuery] = useState("")
    const [debounced, setDebounced] = useState("")
    const [importingId, setImportingId] = useState<string | null>(null)

    useEffect(() => {
        const timer = setTimeout(() => setDebounced(query), 300)
        return () => clearTimeout(timer)
    }, [query])

    const results = useYouTubeArtists(debounced, true)
    const importYouTube = useImportYouTubeArtist()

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
        <AdminModal isOpen title='Import artist from YouTube' onClose={onClose}>
            <div className='relative mb-4'>
                <Search className='text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2' />
                <input
                    type='text'
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder='Search YouTube channels...'
                    autoFocus
                    className='border-border bg-card text-foreground placeholder:text-muted-foreground focus-visible:border-primary focus-visible:outline-ring h-11 w-full rounded-md border pr-4 pl-10 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2'
                />
            </div>
            {results.isLoading ? (
                <div className='flex justify-center py-8'>
                    <Loader2 className='text-primary h-8 w-8 animate-spin' />
                </div>
            ) : !debounced ? (
                <p className='text-muted-foreground py-8 text-center text-sm'>
                    Search to find artists and import their channels
                </p>
            ) : (results.data?.items ?? []).length === 0 ? (
                <p className='text-muted-foreground py-8 text-center text-sm'>
                    No artists found for "{debounced}"
                </p>
            ) : (
                <div className='flex flex-col gap-2'>
                    {(results.data?.items ?? []).map((artist) => (
                        <div
                            key={artist.channel_id}
                            className='border-border flex items-center gap-3 rounded-xl border p-2.5'
                        >
                            <AdminThumb
                                src={artist.thumbnail}
                                alt={artist.name}
                                className='h-11 w-11 rounded-lg'
                            />
                            <div className='min-w-0 flex-1'>
                                <p className='text-foreground truncate text-sm font-semibold'>
                                    {artist.name}
                                </p>
                                <p className='text-muted-foreground text-xs'>
                                    {artist.is_in_library
                                        ? "Already in library"
                                        : `${artist.subscribers?.toLocaleString() ?? "?"} subscribers`}
                                </p>
                            </div>
                            <button
                                onClick={() => handleImport(artist)}
                                disabled={importingId === artist.channel_id}
                                className='bg-primary text-primary-foreground hover:bg-primary-hover flex cursor-pointer items-center gap-1 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-50'
                            >
                                {importingId === artist.channel_id && (
                                    <Loader2 className='h-3 w-3 animate-spin' />
                                )}
                                Import
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </AdminModal>
    )
}

// ------------------------------------------------------------------ #
// Batch import modal
// ------------------------------------------------------------------ #
function BatchImportModal({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
    const [items, setItems] = useState("")
    const [thumbnail, setThumbnail] = useState("")
    const [result, setResult] = useState<string | null>(null)
    const batchImport = useBatchImportArtists()

    const handleSubmit = async () => {
        const lines = items
            .split("\n")
            .map((line) => line.trim())
            .filter(Boolean)
        if (lines.length === 0) {
            toast.error("Enter at least one artist name or URL")
            return
        }
        if (lines.length > 50) {
            toast.error("Maximum 50 artists per batch")
            return
        }
        const response = await batchImport.mutateAsync({
            items: lines,
            thumbnail: thumbnail.trim() || null,
        })
        const failed = response.items.filter((item) => item.status === "failed")
        setResult(
            `${response.imported} imported, ${response.already_exists} already in library, ${response.failed} failed` +
                (failed.length ? ` — ${failed.map((item) => item.input).join(", ")}` : ""),
        )
        onDone()
    }

    return (
        <AdminModal isOpen title='Batch import artists' onClose={onClose}>
            <p className='text-muted-foreground mb-3 text-sm'>
                One per line — an artist name, a YouTube channel ID, or a channel URL (e.g.{" "}
                <code className='bg-surface-2 rounded px-1'>@dafpunk</code>
                ).
            </p>
            <textarea
                value={items}
                onChange={(e) => setItems(e.target.value)}
                rows={6}
                placeholder={"Daft Punk\n@radiohead\nUC98wRBoFyB4QxFQvE4DxXzA"}
                className='border-border bg-card text-foreground focus-visible:border-primary focus-visible:outline-ring mb-3 w-full resize-none rounded-md border p-3 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2'
            />
            <input
                type='text'
                value={thumbnail}
                onChange={(e) => setThumbnail(e.target.value)}
                placeholder='Optional shared thumbnail URL'
                className='border-border bg-card text-foreground focus-visible:border-primary focus-visible:outline-ring mb-4 h-11 w-full rounded-md border px-3 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2'
            />
            {result && (
                <p className='mb-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400'>
                    {result}
                </p>
            )}
            <div className='flex justify-end gap-3'>
                <button
                    onClick={onClose}
                    className='hover:bg-surface-2 text-muted-foreground cursor-pointer rounded-md px-4 py-2 text-sm font-medium transition-colors'
                >
                    Cancel
                </button>
                <button
                    onClick={handleSubmit}
                    disabled={batchImport.isPending}
                    className='bg-primary text-primary-foreground focus-visible:outline-ring flex cursor-pointer items-center gap-2 rounded-md px-6 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-wait disabled:opacity-60'
                >
                    {batchImport.isPending && <Loader2 className='h-4 w-4 animate-spin' />}
                    Import batch
                </button>
            </div>
        </AdminModal>
    )
}

// ------------------------------------------------------------------ #
// Edit modal
// ------------------------------------------------------------------ #
function EditArtistModal({ artist, onClose }: { artist: AdminArtist; onClose: () => void }) {
    const [name, setName] = useState(artist.name)
    const [bio, setBio] = useState(artist.bio ?? "")
    const [genres, setGenres] = useState((artist.genres ?? []).join(", "))
    const [thumbnailUrl, setThumbnailUrl] = useState(artist.thumbnail_url ?? "")
    const { updateArtist } = useAdminArtistActions()

    const handleSave = async () => {
        await updateArtist.mutateAsync({
            id: artist.id,
            update: {
                name: name.trim() || undefined,
                bio: bio.trim() || undefined,
                genres: genres
                    .split(",")
                    .map((genre) => genre.trim())
                    .filter(Boolean),
                thumbnail_url: thumbnailUrl.trim() || undefined,
            },
        })
        onClose()
    }

    return (
        <AdminModal isOpen title={`Edit ${artist.name}`} onClose={onClose}>
            <div className='flex flex-col gap-4'>
                <label className='flex flex-col gap-1.5 text-sm'>
                    <span className='text-foreground font-medium'>Name</span>
                    <input
                        type='text'
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className='border-border bg-card text-foreground focus-visible:border-primary focus-visible:outline-ring h-11 rounded-md border px-3 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2'
                    />
                </label>
                <label className='flex flex-col gap-1.5 text-sm'>
                    <span className='text-foreground font-medium'>Genres</span>
                    <input
                        type='text'
                        value={genres}
                        onChange={(e) => setGenres(e.target.value)}
                        placeholder='rock, electronic, ...'
                        className='border-border bg-card text-foreground focus-visible:border-primary focus-visible:outline-ring h-11 rounded-md border px-3 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2'
                    />
                </label>
                <label className='flex flex-col gap-1.5 text-sm'>
                    <span className='text-foreground font-medium'>Thumbnail URL</span>
                    <input
                        type='text'
                        value={thumbnailUrl}
                        onChange={(e) => setThumbnailUrl(e.target.value)}
                        className='border-border bg-card text-foreground focus-visible:border-primary focus-visible:outline-ring h-11 rounded-md border px-3 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2'
                    />
                </label>
                <label className='flex flex-col gap-1.5 text-sm'>
                    <span className='text-foreground font-medium'>Bio</span>
                    <textarea
                        value={bio}
                        onChange={(e) => setBio(e.target.value)}
                        rows={4}
                        className='border-border bg-card text-foreground focus-visible:border-primary focus-visible:outline-ring w-full resize-none rounded-md border p-3 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2'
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
                        disabled={updateArtist.isPending}
                        className='bg-primary text-primary-foreground focus-visible:outline-ring flex cursor-pointer items-center gap-2 rounded-md px-6 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-wait disabled:opacity-60'
                    >
                        {updateArtist.isPending && <Loader2 className='h-4 w-4 animate-spin' />}
                        Save
                    </button>
                </div>
            </div>
        </AdminModal>
    )
}
