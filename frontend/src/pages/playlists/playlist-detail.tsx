import { PlaylistArt } from "@/components/playlist/playlist-art"
import { CollaboratorsModal } from "@/components/playlist/collaborators-modal"
import { PlaylistMoreInfoModal } from "@/components/playlist-more-info/playlist-more-info-modal"
import { SearchAddModal } from "@/components/playlist/search-add-modal"
import BulkActionBar from "@/components/ui/bulk-action-bar/bulk-action-bar"
import ConfirmationDialog from "@/components/ui/confirmation-dialog/confirmation-dialog"
import ReorderItem from "@/components/ui/reorder-item/reorder-item"
import SortSelect, { type SortSelectOption } from "@/components/ui/sort-select/sort-select"
import ViewToggle from "@/components/ui/view-toggle/view-toggle"
import { usePlayerStore } from "@/hooks/usePlayer"
import { usePlaylistMenu } from "@/hooks/usePlaylistMenu"
import {
    useFollowPlaylist,
    usePlaylist,
    usePlaylists,
    useToggleCollaborative,
} from "@/hooks/usePlaylists"
import { useQueueStore } from "@/hooks/useQueue"
import { useSongSelection } from "@/hooks/useSongSelection"
import { useThemeStore } from "@/hooks/useTheme"
import { formatDuration } from "@/lib/utils"
import { routePaths } from "@/routes"
import { apiService } from "@/services/api.service"
import { type PlaylistDetail, type Song } from "@/types"
import { MESSAGES } from "@/utils/messages"
import { useQueryClient } from "@tanstack/react-query"
import { motion, Reorder } from "framer-motion"
import {
    ChevronLeft,
    ChevronRight,
    Download,
    Edit2,
    Eye,
    EyeOff,
    Heart,
    Import,
    Info,
    LayoutList,
    ListMusic,
    Loader2,
    MoreHorizontal,
    Play,
    Plus,
    RefreshCw,
    Search,
    Settings,
    Shuffle,
    Trash2,
    Users,
    X,
} from "lucide-react"
import { useEffect, useMemo, useState } from "react"
import { createPortal } from "react-dom"
import { useNavigate } from "react-router-dom"
import { toast } from "react-toastify"

const ITEMS_PER_PAGE = 10
const SEARCH_PAGE_SIZE = 500

const SONG_SORT_OPTIONS: SortSelectOption[] = [
    { value: "position:asc", label: "Manual order" },
    { value: "created_at:desc", label: "Recently added" },
    { value: "title:asc", label: "Title A–Z" },
    { value: "title:desc", label: "Title Z–A" },
    { value: "uploader:asc", label: "Artist A–Z" },
    { value: "uploader:desc", label: "Artist Z–A" },
    { value: "duration:asc", label: "Duration ↑" },
    { value: "duration:desc", label: "Duration ↓" },
]

export function PlaylistDetail({ playlistId }: { playlistId: string }) {
    const navigate = useNavigate()
    const queryClient = useQueryClient()
    const { viewMode, setViewMode } = useThemeStore()
    const addDownloadQueue = useQueueStore((s) => s.add)
    const addToNowPlaying = usePlayerStore((s) => s.addToQueue)
    const setPlaylist = usePlayerStore((s) => s.setPlaylist)
    const {
        playlists,
        importPlaylist,
        isImporting,
        removeSongs,
        isRemoving,
        addSongsBulk,
        isAddingBulk,
        createPlaylist,
        renamePlaylist,
        deletePlaylist,
        updatePlaylist,
        isUpdating,
        reorderPlaylist,
        syncPlaylist,
        isSyncing,
    } = usePlaylists()
    const followPlaylist = useFollowPlaylist()
    const toggleCollaborative = useToggleCollaborative()
    const { selectedSongIds, toggleSelect, toggleSelectAll, clearSelection, getSelectedSongs } =
        useSongSelection()

    const [playlistSearch, setPlaylistSearch] = useState("")
    const [debouncedSearch, setDebouncedSearch] = useState("")
    const [isPaginated, setIsPaginated] = useState(true)
    const [playlistSort, setPlaylistSort] = useState("position:asc")
    const [targetPlaylistId, setTargetPlaylistId] = useState("")

    const [isRemoveDialogOpen, setIsRemoveDialogOpen] = useState(false)
    const [removalData, setRemovalData] = useState<{
        playlistId: string
        songIds: string[]
    } | null>(null)
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
    const [isRenameOpen, setIsRenameOpen] = useState(false)
    const [newName, setNewName] = useState("")
    const [isImportModalOpen, setIsImportModalOpen] = useState(false)
    const [importUrl, setImportUrl] = useState("")
    const [isSearchAddOpen, setIsSearchAddOpen] = useState(false)
    const [isCollaboratorsOpen, setIsCollaboratorsOpen] = useState(false)
    const [showMoreInfo, setShowMoreInfo] = useState(false)
    const [isManageOpen, setIsManageOpen] = useState(false)
    const { moreMenuFor, setMoreMenuFor, renderMoreMenu, renderDialogs } = usePlaylistMenu({
        playlists,
    })

    const [playlistSortBy, playlistSortOrder] = playlistSort.split(":") as [
        "title" | "uploader" | "duration" | "created_at" | "position",
        "asc" | "desc",
    ]
    const detailOptions = {
        q: debouncedSearch || undefined,
        sort_by: playlistSortBy,
        order: playlistSortOrder,
        page_size: SEARCH_PAGE_SIZE,
    }
    const playlistQuery = usePlaylist(playlistId, detailOptions)
    const playlist = playlistQuery.data
    const isOwner = playlist?.is_owner ?? false
    const canEdit = isOwner || (playlist?.is_editor ?? false)

    useEffect(() => {
        const timer = setTimeout(() => setDebouncedSearch(playlistSearch), 250)
        return () => clearTimeout(timer)
    }, [playlistSearch])

    useEffect(() => {
        if (!isManageOpen) return
        const close = () => setIsManageOpen(false)
        window.addEventListener("scroll", close, true)
        window.addEventListener("resize", close)
        return () => {
            window.removeEventListener("scroll", close, true)
            window.removeEventListener("resize", close)
        }
    }, [isManageOpen])

    const serverSongs = useMemo(() => playlist?.songs ?? [], [playlist?.songs])
    const totalSongs = playlist?.total_songs ?? serverSongs.length
    const totalDuration =
        playlist?.total_duration ?? serverSongs.reduce((acc, song) => acc + (song.duration || 0), 0)

    const [prevSongs, setPrevSongs] = useState(serverSongs)
    const [localSongs, setLocalSongs] = useState<Song[]>(serverSongs)
    const [currentPage, setCurrentPage] = useState(1)

    if (prevSongs !== serverSongs) {
        setPrevSongs(serverSongs)
        setLocalSongs(serverSongs)
        setCurrentPage(1)
    }

    const totalPages = Math.max(1, Math.ceil(localSongs.length / ITEMS_PER_PAGE))
    const safePage = Math.min(currentPage, totalPages)
    const paginatedSongs = isPaginated
        ? localSongs.slice((safePage - 1) * ITEMS_PER_PAGE, safePage * ITEMS_PER_PAGE)
        : localSongs

    const handlePlay = (index: number) => {
        setPlaylist(localSongs, index, playlistId)
    }

    const handleShuffle = () => {
        const shuffled = [...localSongs].sort(() => Math.random() - 0.5)
        setPlaylist(shuffled, 0, playlistId)
    }

    const handlePageChange = (page: number) => {
        setCurrentPage(page)
    }

    const handlePlaySelected = () => {
        const selected = getSelectedSongs(localSongs)
        if (selected.length > 0) {
            setPlaylist(selected, 0, playlistId)
            clearSelection()
        }
    }

    const handleBulkAddToDownloadQueue = () => {
        const selected = getSelectedSongs(localSongs)
        selected.forEach((song) => {
            addDownloadQueue(song, "audio", false)
        })
        toast.success(`Added ${selected.length} items to download queue`)
        clearSelection()
    }

    const handleBulkAddToPlaylist = async () => {
        if (!targetPlaylistId) return
        const songsToAdd = getSelectedSongs(localSongs)

        try {
            const existing = playlists.find(
                (p) =>
                    p.name?.toLowerCase() === targetPlaylistId.toLowerCase() ||
                    p.id === targetPlaylistId,
            )
            let playlistIdForBulk = existing?.id

            if (!playlistIdForBulk) {
                const newPlaylist = await createPlaylist({ name: targetPlaylistId })
                playlistIdForBulk = newPlaylist.id
            }

            await addSongsBulk({ playlistId: playlistIdForBulk, songs: songsToAdd })

            toast.success(`Added ${songsToAdd.length} items to playlist`)

            clearSelection()
            setTargetPlaylistId("")
        } catch {
            toast.error(MESSAGES.ADD_SONGS_FAILED)
        }
    }

    const handleBulkDownload = () => {
        selectedSongIds.forEach((id) => {
            window.open(apiService.getDownloadUrl(id), "_blank")
        })
        clearSelection()
    }

    const handleBulkRemove = () => {
        setRemovalData({ playlistId, songIds: selectedSongIds })
        setIsRemoveDialogOpen(true)
    }

    const handleReorder = (newSongs: Song[]) => {
        const start = isPaginated ? (safePage - 1) * ITEMS_PER_PAGE : 0
        const updatedSongs = [...localSongs]
        updatedSongs.splice(start, newSongs.length, ...newSongs)
        setLocalSongs(updatedSongs)

        queryClient.setQueryData<PlaylistDetail | null>(
            ["playlist", playlistId, detailOptions],
            (prev) => {
                if (!prev) return prev
                const updatedCacheSongs = [...prev.songs]
                updatedCacheSongs.splice(start, newSongs.length, ...newSongs)
                return { ...prev, songs: updatedCacheSongs }
            },
        )

        reorderPlaylist({ playlistId, songIds: updatedSongs.map((s) => s.id) }).catch(() => {
            // Error toast is handled by the mutation's onError.
        })
    }

    const handleSync = async () => {
        try {
            await syncPlaylist(playlistId)
        } catch {
            // Error toast is handled by the mutation's onError.
        }
    }

    const handleImportMore = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!importUrl) return
        try {
            await importPlaylist({ url: importUrl, id: playlistId })
            setImportUrl("")
            setIsImportModalOpen(false)
        } catch {
            // Error toast is handled by the mutation's onError.
        }
    }

    const handleRename = async (e: React.FormEvent) => {
        e.preventDefault()
        if (newName) {
            await renamePlaylist({ id: playlistId, name: newName })
        }
        setIsRenameOpen(false)
    }

    const handleDelete = () => {
        deletePlaylist(playlistId)
        navigate(routePaths.playlists)
    }

    const handleToggleVisibility = () => {
        if (!playlist) return
        updatePlaylist({
            id: playlistId,
            payload: {
                visibility: playlist.visibility === "public" ? "private" : "public",
            },
        })
    }

    const handleFollow = async () => {
        await followPlaylist.mutateAsync(playlistId)
    }

    const renderManageMenu = () => {
        if (!isManageOpen || !playlist) return null
        const btn = document.querySelector<HTMLElement>(`[data-manage-btn="${playlist.id}"]`)
        if (!btn) return null
        const rect = btn.getBoundingClientRect()

        return createPortal(
            <>
                <div className='fixed inset-0 z-20' onClick={() => setIsManageOpen(false)} />
                <div
                    onClick={(e) => e.stopPropagation()}
                    className='bg-card border-border fixed z-40 w-56 overflow-hidden rounded-xl border p-1 whitespace-nowrap shadow-xl'
                    style={{
                        top: rect.bottom + 4,
                        right: Math.max(8, window.innerWidth - rect.right),
                    }}
                >
                    {isOwner && (
                        <button
                            onClick={() => {
                                handleToggleVisibility()
                                setIsManageOpen(false)
                            }}
                            disabled={isUpdating}
                            className='hover:bg-surface-3 flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-inherit transition-colors disabled:cursor-not-allowed disabled:opacity-50'
                        >
                            {playlist.visibility === "public" ? (
                                <EyeOff className='text-primary h-4 w-4' />
                            ) : (
                                <Eye className='text-primary h-4 w-4' />
                            )}
                            {isUpdating
                                ? "Saving..."
                                : playlist.visibility === "public"
                                  ? "Make Private"
                                  : "Make Public"}
                        </button>
                    )}
                    {isOwner && (
                        <button
                            onClick={() => {
                                setNewName(playlistName)
                                setIsRenameOpen(true)
                                setIsManageOpen(false)
                            }}
                            className='hover:bg-surface-3 flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-inherit transition-colors'
                        >
                            <Edit2 className='text-primary h-4 w-4' /> Rename
                        </button>
                    )}
                    {isOwner && (
                        <button
                            onClick={() => {
                                toggleCollaborative.mutate(playlistId)
                                setIsManageOpen(false)
                            }}
                            disabled={toggleCollaborative.isPending}
                            className='hover:bg-surface-3 flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-inherit transition-colors disabled:cursor-not-allowed disabled:opacity-50'
                        >
                            <Users className='text-primary h-4 w-4' />
                            {toggleCollaborative.isPending
                                ? "Saving..."
                                : playlist.is_collaborative
                                  ? "Disable Collaboration"
                                  : "Enable Collaboration"}
                        </button>
                    )}
                    <button
                        onClick={() => {
                            setIsCollaboratorsOpen(true)
                            setIsManageOpen(false)
                        }}
                        className='hover:bg-surface-3 flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-inherit transition-colors'
                    >
                        <Users className='text-primary h-4 w-4' /> Manage Collaborators
                    </button>
                    {isOwner && (
                        <button
                            onClick={() => {
                                setIsDeleteDialogOpen(true)
                                setIsManageOpen(false)
                            }}
                            className='hover:bg-primary-soft flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-inherit transition-colors'
                        >
                            <Trash2 className='text-primary h-4 w-4' /> Delete Playlist
                        </button>
                    )}
                </div>
            </>,
            document.body,
        )
    }

    const isReorderEnabled = canEdit && viewMode === "list"
    const isBulkActionLoading = isAddingBulk || isRemoving

    if (playlistQuery.isLoading && !playlist) {
        return (
            <div className='flex justify-center pt-20'>
                <Loader2 className='text-primary h-12 w-12 animate-spin' />
            </div>
        )
    }

    const playlistName = playlist?.name ?? ""

    return (
        <div className='max-w-content mx-auto w-full px-4 pt-4 pb-40'>
            <button
                onClick={() => navigate(routePaths.playlists)}
                className='text-muted-foreground hover:text-primary mb-6 flex cursor-pointer items-center gap-1 transition-colors'
            >
                <ChevronLeft className='h-4 w-4' /> Playlists
            </button>

            <div className='mb-8 flex flex-col gap-6 sm:flex-row sm:items-end'>
                <div className='flex justify-center sm:justify-start'>
                    {playlist && (
                        <PlaylistArt
                            playlist={playlist}
                            className='h-56 w-56 shrink-0 rounded-2xl shadow-lg sm:h-64 sm:w-64'
                            iconClassName='h-12 w-12'
                        />
                    )}
                </div>

                <div className='min-w-0 flex-1'>
                    <div className='flex flex-wrap items-center gap-2'>
                        <h1 className='m-0 leading-none font-bold text-inherit capitalize'>
                            {playlistName}
                        </h1>
                        {playlist?.visibility === "public" ? (
                            <span className='flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 font-medium text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400'>
                                <Eye className='h-3.5 w-3.5' /> Public
                            </span>
                        ) : (
                            <span className='bg-surface-3 text-muted-foreground flex items-center gap-1 rounded-full px-2 py-0.5 font-medium'>
                                <EyeOff className='h-3.5 w-3.5' /> Private
                            </span>
                        )}
                        {playlist?.is_collaborative && (
                            <span className='bg-primary-soft text-primary flex items-center gap-1 rounded-full px-2 py-0.5 font-medium'>
                                <Users className='h-3.5 w-3.5' /> Collaborative
                            </span>
                        )}
                    </div>
                    <p className='text-muted-foreground mt-1'>
                        {totalSongs} {totalSongs === 1 ? "song" : "songs"} ·{""}
                        {formatDuration(totalDuration)}
                        {(playlist?.follower_count ?? 0) > 0 && (
                            <span className='ml-2 inline-flex items-center gap-1'>
                                <Heart className='h-3.5 w-3.5' /> {playlist?.follower_count}
                                {""}
                                {playlist?.follower_count === 1 ? "follower" : "followers"}
                            </span>
                        )}
                    </p>
                    {playlist?.description && (
                        <p className='text-muted-foreground mt-2 line-clamp-2 max-w-xl'>
                            {playlist.description}
                        </p>
                    )}
                    {playlist?.description && (
                        <button
                            onClick={() => setShowMoreInfo(true)}
                            className='bg-card hover:border-primary/30 border-border mt-2 flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-1.5 font-medium text-inherit transition-all'
                        >
                            <Info className='h-3.5 w-3.5' /> More Info
                        </button>
                    )}

                    <div className='mt-4 flex flex-wrap items-center gap-2'>
                        <button
                            onClick={() => handlePlay(0)}
                            disabled={localSongs.length === 0}
                            className='bg-primary hover:bg-primary-hover flex h-10 cursor-pointer items-center gap-2 rounded-xl px-4 font-medium text-white transition-colors disabled:cursor-not-allowed disabled:opacity-50'
                        >
                            <Play className='h-4 w-4 translate-x-0.5 fill-current' /> Play
                        </button>
                        <button
                            onClick={handleShuffle}
                            disabled={localSongs.length === 0}
                            className='bg-card hover:border-primary/30 border-border flex h-10 cursor-pointer items-center gap-2 rounded-xl border px-4 font-medium text-inherit transition-all disabled:cursor-not-allowed disabled:opacity-50'
                        >
                            <Shuffle className='h-4 w-4' /> Shuffle
                        </button>
                        {canEdit && (
                            <button
                                onClick={() => setIsSearchAddOpen(true)}
                                className='bg-card hover:border-primary/30 border-border flex h-10 cursor-pointer items-center gap-2 rounded-xl border px-4 font-medium text-inherit transition-all'
                            >
                                <Plus className='h-4 w-4' /> Add Songs
                            </button>
                        )}

                        {canEdit && playlist?.source_url && (
                            <button
                                onClick={handleSync}
                                disabled={isSyncing}
                                title='Fetch new songs from the source URL'
                                className='bg-card hover:border-primary/30 border-border flex h-10 cursor-pointer items-center gap-2 rounded-xl border px-4 font-medium text-inherit transition-all disabled:cursor-not-allowed disabled:opacity-50'
                            >
                                {isSyncing ? (
                                    <Loader2 className='h-4 w-4 animate-spin' />
                                ) : (
                                    <RefreshCw className='h-4 w-4' />
                                )}
                                Sync
                            </button>
                        )}

                        {!isOwner && playlist?.is_following !== undefined && (
                            <button
                                onClick={handleFollow}
                                disabled={followPlaylist.isPending}
                                className={`flex h-10 cursor-pointer items-center gap-2 rounded-xl border px-4 text-sm font-medium transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                                    playlist.is_following
                                        ? "border-primary/30 bg-primary-soft text-primary hover:bg-primary-soft"
                                        : "bg-card border-border hover:border-primary/30 border-border text-inherit"
                                }`}
                            >
                                {followPlaylist.isPending ? (
                                    <Loader2 className='h-4 w-4 animate-spin' />
                                ) : (
                                    <Heart
                                        className={`h-4 w-4 ${
                                            playlist.is_following ? "fill-primary text-primary" : ""
                                        }`}
                                    />
                                )}
                                {playlist.is_following ? "Following" : "Follow"}
                            </button>
                        )}

                        {canEdit && (
                            <button
                                onClick={() => setIsManageOpen(!isManageOpen)}
                                data-manage-btn={playlistId}
                                className='bg-card hover:border-primary/30 border-border flex h-10 cursor-pointer items-center gap-2 rounded-xl border px-4 font-medium text-inherit transition-all'
                                aria-label='Manage playlist'
                            >
                                <Settings className='h-4 w-4' /> Manage
                            </button>
                        )}

                        {isOwner && (
                            <button
                                onClick={() =>
                                    setMoreMenuFor(moreMenuFor === playlistId ? null : playlistId)
                                }
                                data-more-btn={playlistId}
                                className='bg-card hover:border-primary/30 border-border flex h-10 cursor-pointer items-center gap-2 rounded-xl border px-4 font-medium text-inherit transition-all'
                                aria-label='More options'
                            >
                                <MoreHorizontal className='h-4 w-4' /> More
                            </button>
                        )}
                    </div>
                </div>
            </div>

            <div className='mb-6 flex flex-wrap items-center justify-between gap-4'>
                <div className='relative'>
                    <Search className='text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2' />
                    <input
                        type='text'
                        value={playlistSearch}
                        onChange={(e) => {
                            setPlaylistSearch(e.target.value)
                            setCurrentPage(1)
                        }}
                        placeholder='Search in this playlist...'
                        className='border-border bg-card text-foreground focus-visible:border-primary focus-visible:outline-ring h-11 w-64 rounded-md border pr-4 pl-10 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2'
                    />
                </div>

                <div className='flex items-center gap-3'>
                    <SortSelect
                        value={playlistSort}
                        onChange={(value) => {
                            setPlaylistSort(value)
                            setCurrentPage(1)
                        }}
                        options={SONG_SORT_OPTIONS}
                    />
                    <button
                        onClick={() => setIsPaginated(!isPaginated)}
                        className={`border-border bg-card text-foreground flex h-11 cursor-pointer items-center gap-2 rounded-md border px-4 text-sm font-medium transition-colors ${
                            !isPaginated
                                ? "border-primary bg-primary text-primary-foreground"
                                : "bg-card border-border text-foreground hover:border-primary/30"
                        }`}
                        title={
                            isPaginated
                                ? "Disable pagination to view all songs"
                                : "Enable pagination"
                        }
                    >
                        <LayoutList className='h-4 w-4' />
                        <span>{isPaginated ? "Paginated" : "Show All"}</span>
                    </button>
                    <ViewToggle view={viewMode} onChange={setViewMode} />
                </div>
            </div>

            {localSongs.length === 0 ? (
                <div className='flex flex-col items-center gap-4 py-16 text-center'>
                    <span className='bg-primary-soft flex h-20 w-20 items-center justify-center rounded-full'>
                        <ListMusic className='text-primary h-9 w-9' />
                    </span>
                    <div className='flex flex-col gap-1'>
                        <h2 className='font-semibold text-inherit'>
                            {playlistSearch
                                ? "No songs found"
                                : totalSongs === 0
                                  ? "This playlist is empty"
                                  : "No songs here yet"}
                        </h2>
                        <p className='text-muted-foreground'>
                            {playlistSearch
                                ? `Nothing matched "${playlistSearch}". Try a different search.`
                                : "Add songs via 'Add Songs' or from the search page"}
                        </p>
                    </div>
                </div>
            ) : isReorderEnabled ? (
                <Reorder.Group
                    axis='y'
                    values={paginatedSongs}
                    onReorder={handleReorder}
                    className='flex flex-col gap-2'
                >
                    {paginatedSongs.map((song) => (
                        <ReorderItem
                            key={song.id}
                            song={song}
                            selectedSongIds={selectedSongIds}
                            toggleSelect={(id, e) => toggleSelect(id, e, localSongs)}
                            handlePlay={() => handlePlay(localSongs.indexOf(song))}
                            onAddToQueue={() => {
                                addToNowPlaying(song)
                                toast.success(MESSAGES.QUEUE_ADDED)
                            }}
                            onDownload={() =>
                                window.open(apiService.getDownloadUrl(song.id), "_blank")
                            }
                        />
                    ))}
                </Reorder.Group>
            ) : (
                <div
                    className={
                        viewMode === "grid"
                            ? "grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"
                            : "flex flex-col gap-2"
                    }
                >
                    {paginatedSongs.map((song) => {
                        const isSelected = selectedSongIds.includes(song.id)
                        const globalIndex = localSongs.indexOf(song)

                        return viewMode === "grid" ? (
                            <div
                                key={song.id}
                                onClick={(e) => toggleSelect(song.id, e, localSongs)}
                                className={`group relative cursor-pointer overflow-hidden rounded-xl border transition-all ${
                                    isSelected
                                        ? "border-primary bg-primary-soft ring-primary/50 ring-2"
                                        : "bg-card border-border hover:border-primary/40 border-border"
                                }`}
                            >
                                <div className='relative aspect-video w-full overflow-hidden'>
                                    <img
                                        src={song.thumbnail}
                                        alt={song.title}
                                        loading='lazy'
                                        decoding='async'
                                        referrerPolicy='no-referrer'
                                        className='h-full w-full object-cover'
                                    />
                                    <div className='absolute inset-0 flex items-center justify-center gap-3 bg-black/40 opacity-0 transition-opacity group-hover:opacity-100 max-md:opacity-100'>
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation()
                                                handlePlay(globalIndex)
                                            }}
                                            className='bg-primary flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-white shadow-lg transition-transform hover:scale-110'
                                            aria-label='Play Now'
                                        >
                                            <Play className='h-5 w-5 translate-x-0.5 fill-current' />
                                        </button>
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation()
                                                addToNowPlaying(song)
                                                toast.success(MESSAGES.QUEUE_ADDED)
                                            }}
                                            className='flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-white/20 text-white shadow-lg backdrop-blur-md transition-transform hover:scale-110'
                                            aria-label='Add to Queue'
                                        >
                                            <ListMusic className='h-5 w-5' />
                                        </button>
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation()
                                                window.open(
                                                    apiService.getDownloadUrl(song.id),
                                                    "_blank",
                                                )
                                            }}
                                            className='flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-white/20 text-white shadow-lg backdrop-blur-md transition-transform hover:scale-110'
                                            aria-label='Download MP3'
                                        >
                                            <Download className='h-5 w-5' />
                                        </button>
                                    </div>
                                    {isSelected && (
                                        <div className='bg-primary absolute top-2 left-2 flex h-6 w-6 items-center justify-center rounded text-white shadow-lg'>
                                            ✓
                                        </div>
                                    )}
                                    <span className='absolute right-2 bottom-2 rounded bg-black/80 px-2 py-1 text-white'>
                                        {formatDuration(song.duration)}
                                    </span>
                                </div>
                                <div className='p-3'>
                                    <h3 className='line-clamp-2 font-semibold text-inherit'>
                                        {song.title || "Unknown Title"}
                                    </h3>
                                    <p className='text-muted-foreground mt-1'>
                                        {song.uploader || "Unknown Artist"}
                                    </p>
                                </div>
                            </div>
                        ) : (
                            <div
                                key={song.id}
                                onClick={(e) => toggleSelect(song.id, e, localSongs)}
                                className={`group flex cursor-pointer items-center gap-4 rounded-xl border p-2 transition-all select-none ${
                                    isSelected
                                        ? "border-primary bg-primary-soft"
                                        : "bg-card border-border hover:border-primary/30 border-border"
                                }`}
                            >
                                <div className='relative h-14 w-24 shrink-0 overflow-hidden rounded-lg'>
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
                                            onClick={(e) => {
                                                e.stopPropagation()
                                                handlePlay(globalIndex)
                                            }}
                                            className='bg-primary cursor-pointer rounded-full p-1.5 text-white shadow-lg'
                                        >
                                            <Play className='h-4 w-4 translate-x-0.5 fill-current' />
                                        </button>
                                    </div>
                                </div>
                                <div className='min-w-0 flex-1'>
                                    <h3 className='truncate font-semibold text-inherit'>
                                        {song.title || "Unknown Title"}
                                    </h3>
                                    <p className='text-muted-foreground truncate'>
                                        {song.uploader || "Unknown Artist"}
                                    </p>
                                </div>
                                <div className='flex items-center gap-2 pr-2'>
                                    <span className='text-muted-foreground mr-2 font-medium'>
                                        {formatDuration(song.duration)}
                                    </span>
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation()
                                            addToNowPlaying(song)
                                            toast.success(MESSAGES.QUEUE_ADDED)
                                        }}
                                        className='text-muted-foreground hover:bg-surface-3 hover:text-primary flex h-8 w-8 items-center justify-center rounded-lg transition-colors'
                                        aria-label='Add to Queue'
                                    >
                                        <ListMusic className='h-4 w-4' />
                                    </button>
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation()
                                            window.open(
                                                apiService.getDownloadUrl(song.id),
                                                "_blank",
                                            )
                                        }}
                                        className='text-muted-foreground hover:bg-surface-3 hover:text-primary flex h-8 w-8 items-center justify-center rounded-lg transition-colors'
                                        aria-label='Download'
                                    >
                                        <Download className='h-4 w-4' />
                                    </button>
                                    {isSelected && (
                                        <div className='bg-primary ml-2 flex h-5 w-5 items-center justify-center rounded text-white'>
                                            ✓
                                        </div>
                                    )}
                                </div>
                            </div>
                        )
                    })}
                </div>
            )}

            {isPaginated && totalPages > 1 && (
                <div className='mt-8 flex items-center justify-center gap-4'>
                    <button
                        onClick={() => handlePageChange(Math.max(1, safePage - 1))}
                        disabled={safePage === 1}
                        className='bg-card border-border flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border text-inherit shadow-sm disabled:cursor-not-allowed disabled:opacity-50'
                    >
                        <ChevronLeft className='h-5 w-5' />
                    </button>
                    <span className='text-muted-foreground font-medium'>
                        Page {safePage} of {totalPages}
                    </span>
                    <button
                        onClick={() => handlePageChange(Math.min(totalPages, safePage + 1))}
                        disabled={safePage === totalPages}
                        className='bg-card border-border flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border text-inherit shadow-sm disabled:cursor-not-allowed disabled:opacity-50'
                    >
                        <ChevronRight className='h-5 w-5' />
                    </button>
                </div>
            )}

            <BulkActionBar
                isVisible={canEdit && selectedSongIds.length > 0}
                selectedCount={selectedSongIds.length}
                totalCount={localSongs.length}
                onSelectAll={() => toggleSelectAll(localSongs.map((s) => s.id))}
                onPlay={handlePlaySelected}
                playlists={playlists}
                playlistValue={targetPlaylistId}
                onPlaylistValueChange={setTargetPlaylistId}
                onAddToPlaylist={handleBulkAddToPlaylist}
                isPlaylistLoading={isBulkActionLoading}
                onAddToQueue={handleBulkAddToDownloadQueue}
                onDownload={handleBulkDownload}
                onDelete={handleBulkRemove}
                onClear={clearSelection}
            />

            <ConfirmationDialog
                isOpen={isRemoveDialogOpen}
                title='Remove Songs'
                message={`Are you sure you want to remove ${removalData?.songIds.length} songs from the playlist?`}
                confirmText='Remove'
                onConfirm={() => {
                    if (removalData) {
                        removeSongs({
                            playlistId: removalData.playlistId,
                            songIds: removalData.songIds,
                        })
                    }
                    setIsRemoveDialogOpen(false)
                    clearSelection()
                }}
                onCancel={() => setIsRemoveDialogOpen(false)}
                type='danger'
            />

            <ConfirmationDialog
                isOpen={isDeleteDialogOpen}
                title='Delete Playlist'
                message={`Are you sure you want to delete "${playlistName}"? This action cannot be undone.`}
                confirmText='Delete'
                onConfirm={handleDelete}
                onCancel={() => setIsDeleteDialogOpen(false)}
                type='danger'
            />

            {isImportModalOpen && (
                <div
                    className='z-modal fixed inset-0 flex items-center justify-center bg-black/50 p-4'
                    onClick={() => setIsImportModalOpen(false)}
                >
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className='bg-card border-border w-full max-w-xl rounded-2xl border p-6 shadow-xl'
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className='mb-4 flex items-center justify-between'>
                            <h2 className='font-bold text-inherit'>Import from YouTube</h2>
                            <button
                                onClick={() => setIsImportModalOpen(false)}
                                className='text-muted-foreground hover:text-primary cursor-pointer transition-colors'
                            >
                                <X className='h-5 w-5' />
                            </button>
                        </div>

                        {isImporting ? (
                            <div className='flex flex-col items-center gap-3 py-10'>
                                <Loader2 className='text-primary h-10 w-10 animate-spin' />
                                <p className='text-foreground font-medium'>
                                    Importing playlist from YouTube...
                                </p>
                                <p className='text-muted-foreground'>
                                    Large playlists can take a while.
                                </p>
                            </div>
                        ) : (
                            <form onSubmit={handleImportMore} className='flex flex-col gap-5'>
                                <div className='flex flex-col gap-2'>
                                    <label className='text-foreground font-medium'>
                                        YouTube URL
                                    </label>
                                    <input
                                        type='text'
                                        value={importUrl}
                                        onChange={(e) => setImportUrl(e.target.value)}
                                        placeholder='Paste a video or playlist link'
                                        autoFocus
                                        required
                                        className='bg-surface-2 text-foreground border-border h-11 w-full rounded-lg border px-3'
                                    />
                                    <div className='flex flex-col gap-1.5'>
                                        <p className='text-muted-foreground'>
                                            Adds its songs to "{playlistName}".
                                        </p>
                                        <button
                                            type='button'
                                            onClick={() => {
                                                setIsImportModalOpen(false)
                                                setIsSearchAddOpen(true)
                                            }}
                                            className='text-muted-foreground hover:text-primary cursor-pointer self-start font-medium underline-offset-2 transition-colors hover:underline'
                                        >
                                            Looking for a specific song? Browse the catalog instead.
                                        </button>
                                    </div>
                                </div>

                                <div className='flex justify-end gap-2'>
                                    <button
                                        type='button'
                                        onClick={() => setIsImportModalOpen(false)}
                                        className='text-muted-foreground hover:bg-surface-3 cursor-pointer rounded-lg px-4 py-2 font-medium transition-colors'
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type='submit'
                                        disabled={isImporting}
                                        className='bg-primary hover:bg-primary-hover flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2 font-medium text-white transition-colors disabled:cursor-not-allowed disabled:opacity-50'
                                    >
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
                    </motion.div>
                </div>
            )}

            {renderManageMenu()}
            {renderMoreMenu()}
            {renderDialogs()}

            {isRenameOpen && (
                <div
                    className='z-modal fixed inset-0 flex items-center justify-center bg-black/50 p-4'
                    onClick={() => setIsRenameOpen(false)}
                >
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className='bg-card border-border w-full max-w-sm rounded-2xl border p-6 shadow-xl'
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className='mb-4 flex items-center justify-between'>
                            <h2 className='font-bold text-inherit'>Rename Playlist</h2>
                            <button
                                onClick={() => setIsRenameOpen(false)}
                                className='text-muted-foreground hover:text-primary cursor-pointer transition-colors'
                            >
                                <X className='h-5 w-5' />
                            </button>
                        </div>
                        <form onSubmit={handleRename} className='flex flex-col gap-4'>
                            <input
                                type='text'
                                value={newName}
                                onChange={(e) => setNewName(e.target.value)}
                                autoFocus
                                className='bg-surface-2 text-foreground border-border h-11 w-full rounded-lg border px-3'
                            />
                            <div className='flex justify-end gap-2'>
                                <button
                                    type='button'
                                    onClick={() => setIsRenameOpen(false)}
                                    className='text-muted-foreground hover:bg-surface-3 cursor-pointer rounded-lg px-4 py-2 font-medium transition-colors'
                                >
                                    Cancel
                                </button>
                                <button
                                    type='submit'
                                    disabled={!newName.trim()}
                                    className='bg-primary hover:bg-primary-hover cursor-pointer rounded-lg px-4 py-2 font-medium text-white transition-colors disabled:cursor-not-allowed disabled:opacity-50'
                                >
                                    Save
                                </button>
                            </div>
                        </form>
                    </motion.div>
                </div>
            )}

            {isCollaboratorsOpen && (
                <CollaboratorsModal
                    playlistId={playlistId}
                    canManage={isOwner}
                    onClose={() => setIsCollaboratorsOpen(false)}
                />
            )}

            {isSearchAddOpen && (
                <SearchAddModal
                    playlists={playlists}
                    lockedTargetId={playlistId}
                    onClose={() => setIsSearchAddOpen(false)}
                    onSwitchToImport={() => {
                        setIsSearchAddOpen(false)
                        setIsImportModalOpen(true)
                    }}
                />
            )}

            {showMoreInfo && playlist && (
                <PlaylistMoreInfoModal playlist={playlist} onClose={() => setShowMoreInfo(false)} />
            )}
        </div>
    )
}
