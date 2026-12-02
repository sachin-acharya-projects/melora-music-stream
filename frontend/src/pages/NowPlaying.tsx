import { AddToPlaylistModal } from "@/components/playlist/add-to-playlist-modal"
import { LyricsPanel } from "@/components/now-playing/lyrics-panel"
import { ReorderItem } from "@/components/now-playing/reorder-item"
import { ShortcutHelp } from "@/components/now-playing/shortcut-help"
import { SongThumb } from "@/components/song-thumb/song-thumb"
import { type PlaylistItem, usePlayerStore } from "@/hooks/usePlayer"
import { useRelatedSongs } from "@/hooks/useRelatedSongs"
import { useTitle } from "@/hooks/useTitle"
import { cn, formatDuration, slugify } from "@/lib/utils"
import { apiService } from "@/services/api.service"
import { motion, Reorder } from "framer-motion"
import {
    ListMusic,
    ListPlus,
    MicVocal,
    Music2,
    Pause,
    Play,
    Repeat,
    Repeat1,
    RotateCcw,
    RotateCw,
    Shuffle,
    SkipBack,
    SkipForward,
    Sparkles,
    Target,
    Volume1,
    Volume2,
    VolumeX,
} from "lucide-react"
import { useCallback, useEffect, useRef, useState } from "react"
import { useNavigate } from "react-router-dom"
import { toast } from "react-toastify"

export default function NowPlaying() {
    const navigate = useNavigate()
    const {
        currentSong,
        playlist,
        currentIndex,
        isPlaying,
        togglePlay,
        playNext,
        playPrevious,
        repeatMode,
        setRepeatMode,
        shuffle,
        toggleShuffle,
        progress,
        duration,
        reorderPlaylist,
        seekTo,
        volume,
        setVolume,
        addToQueueNext,
        removeFromQueue,
    } = usePlayerStore()

    useTitle(currentSong ? `Playing ${currentSong.title}` : "Now Playing")

    const relatedSongsQuery = useRelatedSongs(currentSong?.id ?? null)
    const relatedSongs = relatedSongsQuery.data ?? []

    const listRef = useRef<HTMLDivElement>(null)
    const activeItemRef = useRef<HTMLButtonElement>(null)
    const scrubRef = useRef<HTMLDivElement>(null)
    const isScrubbingRef = useRef(false)
    const lastVolumeRef = useRef(1)

    const [previewTime, setPreviewTime] = useState<number | null>(null)
    const [menuQueueId, setMenuQueueId] = useState<string | null>(null)
    const [addToPlaylistTarget, setAddToPlaylistTarget] = useState<PlaylistItem | null>(null)
    const [isCurrentOffscreen, setIsCurrentOffscreen] = useState(false)
    const [rightTab, setRightTab] = useState<"queue" | "lyrics">("queue")

    // Auto-scroll to active item
    useEffect(() => {
        if (activeItemRef.current && listRef.current) {
            const container = listRef.current
            const item = activeItemRef.current
            const scrollPos =
                item.offsetTop -
                container.offsetTop -
                container.clientHeight / 2 +
                item.clientHeight / 2
            container.scrollTo({
                top: scrollPos,
                behavior: "smooth",
            })
        }
    }, [currentIndex, playlist, rightTab])

    // Track whether the current song has scrolled out of the visible list area
    const checkActiveVisibility = useCallback(() => {
        const container = listRef.current
        const item = activeItemRef.current
        if (!container || !item) {
            setIsCurrentOffscreen(false)
            return
        }
        const itemTop = item.offsetTop
        const itemBottom = itemTop + item.clientHeight
        const isVisible =
            itemTop >= container.scrollTop - 8 &&
            itemBottom <= container.scrollTop + container.clientHeight + 8
        setIsCurrentOffscreen(!isVisible)
    }, [])

    useEffect(() => {
        const container = listRef.current
        if (!container) return
        const onScroll = () => checkActiveVisibility()
        container.addEventListener("scroll", onScroll)
        checkActiveVisibility()
        return () => container.removeEventListener("scroll", onScroll)
    }, [checkActiveVisibility, currentIndex, playlist])

    // Keep the last non-zero volume around so the volume button can toggle mute
    useEffect(() => {
        if (volume > 0) lastVolumeRef.current = volume
    }, [volume])

    const toggleMute = useCallback(() => {
        if (volume === 0) {
            setVolume(lastVolumeRef.current || 0.5)
        } else {
            setVolume(0)
        }
    }, [volume, setVolume])

    const seekBy = useCallback(
        (delta: number) => {
            const upper = duration > 0 ? duration : progress + delta
            seekTo(Math.min(Math.max(0, progress + delta), upper))
        },
        [progress, duration, seekTo],
    )

    // Keyboard shortcuts
    useEffect(() => {
        const handler = (e: KeyboardEvent) => {
            const target = e.target as HTMLElement | null
            if (
                target &&
                (target.tagName === "INPUT" ||
                    target.tagName === "TEXTAREA" ||
                    target.tagName === "SELECT" ||
                    target.isContentEditable)
            ) {
                return
            }
            if (!currentSong) return

            switch (e.key.toLowerCase()) {
                case " ":
                    e.preventDefault()
                    togglePlay()
                    break
                case "arrowleft":
                    seekBy(-10)
                    break
                case "arrowright":
                    seekBy(10)
                    break
                case "arrowup":
                    e.preventDefault()
                    setVolume(Math.min(1, volume + 0.1))
                    break
                case "arrowdown":
                    e.preventDefault()
                    setVolume(Math.max(0, volume - 0.1))
                    break
                case "n":
                    playNext()
                    break
                case "p":
                    playPrevious()
                    break
            }
        }

        window.addEventListener("keydown", handler)
        return () => window.removeEventListener("keydown", handler)
    }, [currentSong, togglePlay, playNext, playPrevious, seekBy, volume, setVolume])

    if (!currentSong) {
        return (
            <div className='flex min-h-[70vh] flex-col items-center justify-center gap-4 text-center'>
                <div className='bg-surface-2 rounded-full p-8'>
                    <Music2 className='text-muted-foreground h-16 w-16' />
                </div>
                <h2 className='text-foreground text-2xl font-bold'>No music playing</h2>
                <p className='text-muted-foreground'>
                    Select a song from search or your playlists to start listening.
                </p>
            </div>
        )
    }

    const cycleRepeat = () => {
        if (repeatMode === "none") setRepeatMode("all")
        else if (repeatMode === "all") setRepeatMode("one")
        else setRepeatMode("none")
    }

    const scrollToActive = () => {
        if (activeItemRef.current && listRef.current) {
            const container = listRef.current
            const item = activeItemRef.current
            const scrollPos =
                item.offsetTop -
                container.offsetTop -
                container.clientHeight / 2 +
                item.clientHeight / 2
            container.scrollTo({ top: scrollPos, behavior: "smooth" })
        }
    }

    const handleSelect = (item: PlaylistItem, index: number) => {
        usePlayerStore.setState({
            currentIndex: index,
            currentSong: item,
            isPlaying: true,
            progress: 0,
        })
    }

    const playRelated = (index: number) => {
        if (relatedSongs.length === 0) return
        usePlayerStore.setState({
            playlist: relatedSongs.map((s) => ({ ...s, queueId: s.id })),
            currentIndex: index,
            currentSong: { ...relatedSongs[index], queueId: relatedSongs[index].id },
            isPlaying: true,
            progress: 0,
        })
        usePlayerStore.getState().syncWithBackend()
    }

    const progressRatio = duration > 0 ? progress / duration : 0

    const handleScrubMove = (clientX: number) => {
        const rect = scrubRef.current?.getBoundingClientRect()
        if (!rect) return
        const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width))
        const time = Math.round(ratio * duration)
        setPreviewTime(time)
        if (isScrubbingRef.current) {
            seekTo(time)
        }
    }

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className='max-w-wide mx-auto w-full px-4 py-10 sm:px-6'
        >
            <div className='grid grid-cols-1 gap-12 lg:grid-cols-2'>
                {/* Left side: Main Player */}
                <div className='flex flex-col gap-8'>
                    <div
                        className={cn(
                            "dark:shadow-primary/10 relative aspect-square w-full overflow-hidden rounded-3xl shadow-2xl",
                            isPlaying && "ring-primary/30 ring-4",
                        )}
                    >
                        <SongThumb song={currentSong} />
                        {isPlaying && (
                            <div className='pointer-events-none absolute inset-0 flex items-end justify-center bg-gradient-to-t from-black/60 via-black/0 to-black/0 pb-10'>
                                <div className='flex h-10 items-end gap-1.5'>
                                    <div className='animate-music-bar-1 bg-primary w-1.5 rounded-full' />
                                    <div className='animate-music-bar-2 bg-primary w-1.5 rounded-full' />
                                    <div className='animate-music-bar-3 bg-primary w-1.5 rounded-full' />
                                </div>
                            </div>
                        )}
                    </div>

                    <div className='flex items-start justify-between gap-4'>
                        <div className='min-w-0'>
                            <h1 className='text-foreground truncate text-2xl font-bold'>
                                {currentSong.title}
                            </h1>
                            <button
                                onClick={() =>
                                    navigate(`/artists/${slugify(currentSong.uploader)}`)
                                }
                                className='text-muted-foreground hover:text-primary max-w-full cursor-pointer truncate text-lg transition-colors'
                                aria-label={`View ${currentSong.uploader}`}
                            >
                                {currentSong.uploader}
                            </button>
                        </div>
                        <div className='flex shrink-0 items-center gap-2'>
                            <ShortcutHelp />
                        </div>
                    </div>

                    <div className='flex flex-col gap-4'>
                        <div className='flex items-center gap-3'>
                            <button
                                onClick={() => seekBy(-15)}
                                className='text-muted-foreground hover:bg-surface-2 hover:text-foreground cursor-pointer rounded-full p-2 transition-colors'
                                aria-label='Back 15 seconds'
                            >
                                <RotateCcw className='h-5 w-5' />
                            </button>

                            <div
                                ref={scrubRef}
                                className='group/scrub relative h-6 flex-1 cursor-pointer touch-none'
                                onPointerDown={(e) => {
                                    isScrubbingRef.current = true
                                    e.currentTarget.setPointerCapture(e.pointerId)
                                    handleScrubMove(e.clientX)
                                }}
                                onPointerMove={(e) => handleScrubMove(e.clientX)}
                                onPointerUp={() => {
                                    isScrubbingRef.current = false
                                }}
                                onPointerLeave={() => {
                                    if (isScrubbingRef.current) return
                                    setPreviewTime(null)
                                }}
                            >
                                <div className='bg-surface-3 absolute top-1/2 h-2 w-full -translate-y-1/2 overflow-hidden rounded-full'>
                                    <div
                                        className='bg-primary h-full rounded-full'
                                        style={{ width: `${progressRatio * 100}%` }}
                                    />
                                </div>
                                <div
                                    className='bg-primary absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full shadow-md transition-transform group-hover/scrub:scale-125'
                                    style={{ left: `${progressRatio * 100}%` }}
                                />
                                {previewTime !== null && (
                                    <div
                                        className='bg-popover text-popover-foreground pointer-events-none absolute -top-8 z-10 -translate-x-1/2 rounded-md px-2 py-1 text-xs font-medium shadow-lg'
                                        style={{
                                            left: `${(
                                                (previewTime / (duration || 1)) *
                                                100
                                            ).toFixed(2)}%`,
                                        }}
                                    >
                                        {formatDuration(previewTime)}
                                    </div>
                                )}
                            </div>

                            <button
                                onClick={() => seekBy(15)}
                                className='text-muted-foreground hover:bg-surface-2 hover:text-foreground cursor-pointer rounded-full p-2 transition-colors'
                                aria-label='Forward 15 seconds'
                            >
                                <RotateCw className='h-5 w-5' />
                            </button>
                        </div>

                        <div className='text-muted-foreground flex justify-between text-sm font-medium'>
                            <span>{formatDuration(progress)}</span>
                            <span>{formatDuration(duration)}</span>
                        </div>
                    </div>

                    <div className='flex items-center'>
                        <div className='flex flex-1 items-center gap-2'>
                            <button
                                onClick={toggleShuffle}
                                className={cn(
                                    "cursor-pointer rounded-full p-2 transition-colors",
                                    shuffle
                                        ? "bg-primary-soft text-primary"
                                        : "text-muted-foreground hover:bg-surface-2",
                                )}
                                aria-label='Shuffle'
                            >
                                <Shuffle className='h-6 w-6' />
                            </button>

                            <button
                                onClick={cycleRepeat}
                                className={cn(
                                    "cursor-pointer rounded-full p-2 transition-colors",
                                    repeatMode !== "none"
                                        ? "bg-primary-soft text-primary"
                                        : "text-muted-foreground hover:bg-surface-2",
                                )}
                                aria-label='Repeat mode'
                            >
                                {repeatMode === "one" ? (
                                    <Repeat1 className='h-6 w-6' />
                                ) : (
                                    <Repeat className='h-6 w-6' />
                                )}
                            </button>
                        </div>

                        <div className='flex flex-2 items-center justify-center gap-3'>
                            <button
                                onClick={playPrevious}
                                className='text-muted-foreground hover:text-primary hover:text-primary cursor-pointer'
                            >
                                <SkipBack className='h-8 w-8 fill-current' />
                            </button>

                            <button
                                onClick={togglePlay}
                                className='bg-primary text-primary-foreground shadow-primary/25 flex h-20 w-20 cursor-pointer items-center justify-center rounded-full shadow-xl transition-transform hover:scale-105 active:scale-95'
                            >
                                {isPlaying ? (
                                    <Pause className='h-10 w-10 fill-current' />
                                ) : (
                                    <Play className='h-10 w-10 translate-x-1 fill-current' />
                                )}
                            </button>

                            <button
                                onClick={playNext}
                                className='text-muted-foreground hover:text-primary hover:text-primary cursor-pointer'
                            >
                                <SkipForward className='h-8 w-8 fill-current' />
                            </button>
                        </div>

                        <div className='group flex flex-1 items-center justify-end'>
                            <button
                                onClick={toggleMute}
                                className='text-muted-foreground hover:bg-surface-2 cursor-pointer rounded-full p-2 transition-colors'
                                aria-label={volume === 0 ? "Unmute" : "Mute"}
                            >
                                {volume === 0 ? (
                                    <VolumeX className='h-6 w-6' />
                                ) : volume < 0.5 ? (
                                    <Volume1 className='h-6 w-6' />
                                ) : (
                                    <Volume2 className='h-6 w-6' />
                                )}
                            </button>
                            <div className='flex h-5 w-0 items-center overflow-hidden transition-all duration-300 group-focus-within:ml-1 group-focus-within:w-28 group-hover:ml-1 group-hover:w-28 max-md:ml-1 max-md:w-28'>
                                <input
                                    type='range'
                                    min='0'
                                    max='1'
                                    step='0.01'
                                    value={volume}
                                    onChange={(e) => setVolume(parseFloat(e.target.value))}
                                    className='bg-surface-2 accent-primary h-1 w-24 cursor-pointer appearance-none rounded-full'
                                />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Right side: Up Next / Lyrics */}
                <div className='flex flex-col gap-6'>
                    <div className='border-border flex items-center justify-between gap-2 border-b pb-4'>
                        <div className='bg-surface-2 flex items-center gap-1 rounded-xl p-1'>
                            <button
                                onClick={() => setRightTab("queue")}
                                className={cn(
                                    "flex cursor-pointer items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-semibold transition-all",
                                    rightTab === "queue"
                                        ? "bg-primary text-primary-foreground shadow-sm"
                                        : "text-muted-foreground hover:text-foreground hover:text-primary",
                                )}
                            >
                                <ListMusic className='h-4 w-4' /> Up Next
                            </button>
                            <button
                                onClick={() => setRightTab("lyrics")}
                                className={cn(
                                    "flex cursor-pointer items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-semibold transition-all",
                                    rightTab === "lyrics"
                                        ? "bg-primary text-primary-foreground shadow-sm"
                                        : "text-muted-foreground hover:text-foreground hover:text-primary",
                                )}
                            >
                                <MicVocal className='h-4 w-4' /> Lyrics
                            </button>
                        </div>
                    </div>

                    {rightTab === "lyrics" ? (
                        currentSong ? (
                            <LyricsPanel song={currentSong} />
                        ) : (
                            <p className='text-muted-foreground py-16 text-center text-sm'>
                                Nothing playing right now.
                            </p>
                        )
                    ) : (
                        <>
                            <div className='flex items-center gap-2'>
                                <button
                                    onClick={scrollToActive}
                                    className={cn(
                                        "flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors",
                                        isCurrentOffscreen
                                            ? "border-primary/30 bg-primary-soft text-primary hover:bg-primary-hover"
                                            : "border-border text-muted-foreground hover:border-primary/40 hover:text-primary",
                                    )}
                                    aria-label='Scroll to current song'
                                >
                                    <Target
                                        className={cn(
                                            "h-4 w-4",
                                            isCurrentOffscreen && "animate-pulse",
                                        )}
                                    />
                                    Now playing
                                </button>
                                <span className='text-muted-foreground ml-auto text-sm'>
                                    {playlist.length} songs
                                </span>
                            </div>

                            <div
                                ref={listRef}
                                className='scrollbar-thumb-border scrollbar-thumb-border relative flex max-h-[55vh] scrollbar-thin flex-col gap-2 overflow-y-auto pr-2'
                            >
                                <Reorder.Group
                                    axis='y'
                                    values={playlist}
                                    onReorder={reorderPlaylist}
                                    className='flex flex-col gap-2'
                                >
                                    {playlist.map((item, index) => (
                                        <ReorderItem
                                            key={item.queueId}
                                            item={item}
                                            index={index}
                                            activeIndex={currentIndex}
                                            isPlaying={isPlaying}
                                            onSelect={() => handleSelect(item, index)}
                                            activeRef={
                                                index === currentIndex ? activeItemRef : null
                                            }
                                            menuOpen={menuQueueId === item.queueId}
                                            onOpenMenu={() => setMenuQueueId(item.queueId)}
                                            onCloseMenu={() => setMenuQueueId(null)}
                                            onPlayNext={() => {
                                                addToQueueNext(item)
                                                toast.success(`"${item.title}" added to play next`)
                                            }}
                                            onAddToPlaylist={() => {
                                                setMenuQueueId(null)
                                                setAddToPlaylistTarget(item)
                                            }}
                                            onDownload={() => {
                                                window.open(
                                                    apiService.getDownloadUrl(item.id),
                                                    "_blank",
                                                )
                                            }}
                                            onRemove={() => {
                                                setMenuQueueId(null)
                                                removeFromQueue(item.queueId)
                                            }}
                                        />
                                    ))}
                                </Reorder.Group>
                            </div>

                            {relatedSongs.length > 0 && (
                                <div className='border-border flex flex-col gap-3 border-t pt-6'>
                                    <div className='flex items-center justify-between gap-3'>
                                        <div className='flex items-center gap-2'>
                                            <Sparkles className='text-primary h-4 w-4 shrink-0' />
                                            <div className='flex flex-col gap-0.5'>
                                                <h3 className='text-foreground text-sm font-bold'>
                                                    Play something similar
                                                </h3>
                                                <p className='text-muted-foreground text-xs'>
                                                    Similar songs picked for you
                                                </p>
                                            </div>
                                        </div>
                                        <button
                                            onClick={() => playRelated(0)}
                                            className='bg-primary text-primary-foreground hover:bg-primary-hover flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors'
                                            aria-label='Play all similar songs'
                                        >
                                            <Play className='h-3.5 w-3.5 fill-current' /> Play all
                                        </button>
                                    </div>
                                    <div className='flex flex-col gap-1'>
                                        {relatedSongs.map((song, index) => (
                                            <div
                                                key={song.id}
                                                className='group hover:bg-surface-2 flex items-center gap-3 rounded-xl p-2 transition-colors'
                                            >
                                                <div className='h-10 w-10 shrink-0 overflow-hidden rounded-lg'>
                                                    <SongThumb song={song} />
                                                </div>
                                                <div className='min-w-0 flex-1'>
                                                    <p className='text-foreground truncate text-sm font-medium'>
                                                        {song.title}
                                                    </p>
                                                    <p className='text-muted-foreground truncate text-xs'>
                                                        {song.uploader}
                                                    </p>
                                                </div>
                                                <span className='text-muted-foreground text-xs'>
                                                    {formatDuration(song.duration)}
                                                </span>
                                                <button
                                                    onClick={() => playRelated(index)}
                                                    className='text-muted-foreground hover:text-primary cursor-pointer rounded-full p-1.5 transition-colors'
                                                    aria-label='Play'
                                                >
                                                    <Play className='h-4 w-4 fill-current' />
                                                </button>
                                                <button
                                                    onClick={() => {
                                                        addToQueueNext(song)
                                                        toast.success(
                                                            `"${song.title}" added to play next`,
                                                        )
                                                    }}
                                                    className='text-muted-foreground hover:text-primary cursor-pointer rounded-full p-1.5 transition-colors'
                                                    aria-label='Play next'
                                                >
                                                    <ListPlus className='h-4 w-4' />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </>
                    )}
                </div>
            </div>

            {addToPlaylistTarget && (
                <AddToPlaylistModal
                    songs={[addToPlaylistTarget]}
                    onClose={() => setAddToPlaylistTarget(null)}
                />
            )}
        </motion.div>
    )
}
