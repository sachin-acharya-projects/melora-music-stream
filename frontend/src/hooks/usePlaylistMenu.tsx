import ConfirmationDialog from "@/components/ui/confirmation-dialog/confirmation-dialog"
import { usePlaylist, usePlaylists } from "@/hooks/usePlaylists"
import { useQueueStore } from "@/hooks/useQueue"
import { absolutePath, routePaths } from "@/routes"
import { playlistService } from "@/services/playlist.service"
import { type Playlist, type Song } from "@/types"
import { motion } from "framer-motion"
import { ChevronDown, Download, GitMerge, Loader2, Share2, Sparkles, X } from "lucide-react"
import { useEffect, useState } from "react"
import { createPortal } from "react-dom"
import { toast } from "react-toastify"

export function usePlaylistMenu({ playlists }: { playlists: Playlist[] }) {
    const addDownloadQueue = useQueueStore((s) => s.add)
    const { addSongsBulk, isAddingBulk, removeSongs, isRemoving } = usePlaylists()

    const [moreMenuFor, setMoreMenuFor] = useState<string | null>(null)
    const [isSharing, setIsSharing] = useState(false)
    const [dedupTarget, setDedupTarget] = useState<{ playlist: Playlist; songs: Song[] } | null>(
        null,
    )
    const [mergePlaylist, setMergePlaylist] = useState<Playlist | null>(null)
    const [mergeTargetId, setMergeTargetId] = useState("")
    const [mergeSourceSongs, setMergeSourceSongs] = useState<Song[]>([])

    const { data: menuDetail } = usePlaylist(moreMenuFor, { page_size: 500 })

    const songsFor = (playlist: Playlist): Song[] =>
        menuDetail?.id === playlist.id && menuDetail.songs.length > 0
            ? menuDetail.songs
            : (playlist.songs ?? [])

    const handleDownloadAll = (playlist: Playlist) => {
        const songs = songsFor(playlist)
        if (songs.length === 0) {
            toast.error("This playlist has no songs to download")
            setMoreMenuFor(null)
            return
        }
        songs.forEach((song) => addDownloadQueue(song, "audio", false))
        toast.success(`Added ${songs.length} songs to download queue`)
        setMoreMenuFor(null)
    }

    const handleShare = async (playlist: Playlist) => {
        setIsSharing(true)
        try {
            const token = await playlistService.createShareLink(playlist.id)
            await navigator.clipboard.writeText(
                `${window.location.origin}${absolutePath(routePaths.sharedPlaylist(token))}`,
            )
            toast.success("Share link copied")
        } catch {
            toast.error("Failed to create share link")
        }
        setIsSharing(false)
        setMoreMenuFor(null)
    }

    const handleOpenMerge = (playlist: Playlist) => {
        const others = playlists.filter((p) => p.id !== playlist.id)
        if (others.length < 1) {
            toast.error("Create at least two playlists to merge")
            setMoreMenuFor(null)
            return
        }
        setMergeSourceSongs(songsFor(playlist))
        setMergeTargetId(others[0].id)
        setMergePlaylist(playlist)
        setMoreMenuFor(null)
    }

    const openDedup = (playlist: Playlist) => {
        setDedupTarget({ playlist, songs: songsFor(playlist) })
        setMoreMenuFor(null)
    }

    const dedupCount = dedupTarget
        ? dedupTarget.songs.length - new Set(dedupTarget.songs.map((s) => s.id)).size
        : 0

    const confirmDedup = () => {
        if (!dedupTarget || dedupCount === 0) {
            setDedupTarget(null)
            return
        }
        const seen = new Set<string>()
        const dupIds: string[] = []
        for (const song of dedupTarget.songs) {
            if (seen.has(song.id)) {
                dupIds.push(song.id)
            } else {
                seen.add(song.id)
            }
        }
        removeSongs({ playlistId: dedupTarget.playlist.id, songIds: dupIds })
        setDedupTarget(null)
    }

    const confirmMerge = async () => {
        if (!mergePlaylist || !mergeTargetId) return
        const target = playlists.find((p) => p.id === mergeTargetId && p.id !== mergePlaylist.id)
        if (!target) return
        try {
            const targetDetail = await playlistService.getById(target.id, { page_size: 500 })
            const targetIds = new Set(targetDetail.songs.map((s) => s.id))
            const songsToAdd = mergeSourceSongs.filter((s) => !targetIds.has(s.id))
            await addSongsBulk({ playlistId: target.id, songs: songsToAdd })
            toast.success(`Merged ${songsToAdd.length} songs into ${target.name}`)
        } catch {
            toast.error("Failed to merge playlists")
        }
        setMergePlaylist(null)
        setMergeTargetId("")
    }

    const isMergeLoading = isAddingBulk || isRemoving

    useEffect(() => {
        if (!moreMenuFor) return
        const close = () => setMoreMenuFor(null)
        window.addEventListener("scroll", close, true)
        window.addEventListener("resize", close)
        return () => {
            window.removeEventListener("scroll", close, true)
            window.removeEventListener("resize", close)
        }
    }, [moreMenuFor])

    const renderMoreMenu = () => {
        const playlist = playlists.find((p) => p.id === moreMenuFor)
        if (!playlist) return null
        const btn = document.querySelector<HTMLElement>(`[data-more-btn="${playlist.id}"]`)
        if (!btn) return null
        const rect = btn.getBoundingClientRect()

        return createPortal(
            <>
                <div className='fixed inset-0 z-20' onClick={() => setMoreMenuFor(null)} />
                <div
                    onClick={(e) => e.stopPropagation()}
                    className='bg-card border-border fixed z-40 w-48 overflow-hidden rounded-xl border p-1 shadow-xl'
                    style={{
                        top: rect.bottom + 4,
                        right: Math.max(8, window.innerWidth - rect.right),
                    }}
                >
                    <button
                        onClick={() => handleDownloadAll(playlist)}
                        className='hover:bg-surface-3 flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-inherit transition-colors'
                    >
                        <Download className='text-primary h-4 w-4' /> Download All
                    </button>
                    <button
                        onClick={() => openDedup(playlist)}
                        className='hover:bg-surface-3 flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-inherit transition-colors'
                    >
                        <Sparkles className='text-primary h-4 w-4' /> Deduplicate
                    </button>
                    <button
                        onClick={() => handleOpenMerge(playlist)}
                        className='hover:bg-surface-3 flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-inherit transition-colors'
                    >
                        <GitMerge className='text-primary h-4 w-4' /> Merge into…
                    </button>
                    <button
                        onClick={() => handleShare(playlist)}
                        disabled={isSharing}
                        className='hover:bg-surface-3 flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-inherit transition-colors disabled:cursor-not-allowed disabled:opacity-50'
                    >
                        <Share2 className='text-primary h-4 w-4' /> Copy Share Link
                    </button>
                </div>
            </>,
            document.body,
        )
    }

    const renderDialogs = () => (
        <>
            <ConfirmationDialog
                isOpen={!!dedupTarget}
                title='Deduplicate'
                message={
                    dedupCount > 0
                        ? `Remove ${dedupCount} duplicate ${dedupCount === 1 ? "song" : "songs"} from "${dedupTarget?.playlist.name}"?`
                        : `No duplicate songs found in "${dedupTarget?.playlist.name}".`
                }
                confirmText={dedupCount > 0 ? "Remove" : "OK"}
                onConfirm={confirmDedup}
                onCancel={() => setDedupTarget(null)}
                type={dedupCount > 0 ? "danger" : "info"}
            />

            {mergePlaylist && (
                <div
                    className='z-modal fixed inset-0 flex items-center justify-center bg-black/50 p-4'
                    onClick={() => setMergePlaylist(null)}
                >
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className='bg-card border-border w-full max-w-xl rounded-2xl border p-6 shadow-xl'
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className='mb-4 flex items-center justify-between'>
                            <h2 className='font-bold text-inherit'>Merge into another playlist</h2>
                            <button
                                onClick={() => setMergePlaylist(null)}
                                className='text-muted-foreground hover:text-primary cursor-pointer transition-colors'
                            >
                                <X className='h-5 w-5' />
                            </button>
                        </div>

                        <div className='flex flex-col gap-4'>
                            <div className='border-border bg-surface-2 bg-surface-2/30 rounded-xl border p-3 text-sm'>
                                <p className='text-muted-foreground tracking-wider uppercase'>
                                    Source
                                </p>
                                <p className='mt-1 font-medium text-inherit capitalize'>
                                    {mergePlaylist.name}
                                </p>
                                <p className='text-muted-foreground'>
                                    {mergeSourceSongs.length} songs
                                </p>
                            </div>

                            <div className='flex flex-col gap-1.5'>
                                <label className='text-foreground font-medium'>Merge into</label>
                                <div className='relative'>
                                    <select
                                        value={mergeTargetId}
                                        onChange={(e) => setMergeTargetId(e.target.value)}
                                        className='bg-surface-2 text-foreground border-border h-11 w-full cursor-pointer appearance-none rounded-lg border px-3 pr-10'
                                    >
                                        {playlists
                                            .filter((p) => p.id !== mergePlaylist.id)
                                            .map((p) => (
                                                <option
                                                    key={p.id}
                                                    value={p.id}
                                                    className='capitalize'
                                                >
                                                    {p.name}
                                                </option>
                                            ))}
                                    </select>
                                    <ChevronDown className='text-muted-foreground pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2' />
                                </div>
                                <p className='text-muted-foreground'>
                                    Songs already in the target are skipped.
                                </p>
                            </div>

                            <div className='flex justify-end gap-2 pt-2'>
                                <button
                                    type='button'
                                    onClick={() => setMergePlaylist(null)}
                                    className='text-muted-foreground hover:bg-surface-3 cursor-pointer rounded-lg px-4 py-2 font-medium transition-colors'
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={confirmMerge}
                                    disabled={isMergeLoading || !mergeTargetId}
                                    className='bg-primary hover:bg-primary-hover flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2 font-medium text-white transition-colors disabled:cursor-not-allowed disabled:opacity-50'
                                >
                                    {isMergeLoading ? (
                                        <Loader2 className='h-4 w-4 animate-spin' />
                                    ) : (
                                        <GitMerge className='h-4 w-4' />
                                    )}
                                    Merge
                                </button>
                            </div>
                        </div>
                    </motion.div>
                </div>
            )}
        </>
    )

    return {
        moreMenuFor,
        setMoreMenuFor,
        renderMoreMenu,
        renderDialogs,
    }
}
