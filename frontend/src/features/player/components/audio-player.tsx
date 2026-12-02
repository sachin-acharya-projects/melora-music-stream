import { playerApi } from "@/features/player/api"
import { MiniPlayer } from "@/features/player/components/mini-player"
import { useListenTracking } from "@/features/player/hooks/use-listen-tracking"
import { useMediaSession } from "@/features/player/hooks/use-media-session"
import { useStreaming } from "@/features/player/hooks/use-streaming"
import { usePlayerStore } from "@/features/player/store"
import { AnimatePresence } from "framer-motion"
import { useCallback, useEffect, useRef, useState } from "react"
import { useLocation } from "react-router-dom"
import { toast } from "react-toastify"

export function AudioPlayer() {
    // Narrow selectors: this component must not re-render on every timeupdate.
    const currentSong = usePlayerStore((s) => s.currentSong)
    const isPlaying = usePlayerStore((s) => s.isPlaying)
    const seekTime = usePlayerStore((s) => s.seekTime)
    const volume = usePlayerStore((s) => s.volume)

    const location = useLocation()
    const audioRef = useRef<HTMLAudioElement>(null)
    const [isBuffering, setIsBuffering] = useState(false)
    // Song ids whose stream URL has already been refetched after an error.
    const retriedRef = useRef(new Set<string>())
    const tracker = useListenTracking()

    useMediaSession()

    const streamQuery = useStreaming(currentSong?.id)
    const streamUrl = streamQuery.data?.url || null
    const refetchStream = streamQuery.refetch

    useEffect(() => {
        const audio = audioRef.current
        if (!audio || !streamUrl) return
        if (isPlaying) {
            audio.play().catch(() => usePlayerStore.getState().setPlaying(false))
        } else {
            audio.pause()
        }
    }, [isPlaying, streamUrl])

    useEffect(() => {
        if (audioRef.current && seekTime !== null) {
            audioRef.current.currentTime = seekTime
            usePlayerStore.setState({ seekTime: null })
        }
    }, [seekTime])

    useEffect(() => {
        if (audioRef.current) audioRef.current.volume = volume
    }, [volume])

    const handleTimeUpdate = useCallback(() => {
        const audio = audioRef.current
        if (!audio) return
        const { setProgress, isPlaying: playing, currentSong: song } = usePlayerStore.getState()
        setProgress(audio.currentTime)
        if (playing && song) tracker.onProgress(song, audio.currentTime, audio.duration)
    }, [tracker])

    const handleLoadedMetadata = useCallback(() => {
        const audio = audioRef.current
        if (!audio) return
        const realDuration = audio.duration
        usePlayerStore.getState().setDuration(realDuration)

        // Some sources don't carry a duration, so the queue shows 0:00. Once
        // the audio element knows the real length, back-fill it into the
        // current queue item so the up-next list shows the actual duration.
        if (!Number.isFinite(realDuration) || realDuration <= 0) return
        const rounded = Math.round(realDuration)
        const { playlist, currentIndex, currentSong: song } = usePlayerStore.getState()
        const current = playlist[currentIndex]
        if (!current || current.duration === rounded) return

        const updatedPlaylist = [...playlist]
        updatedPlaylist[currentIndex] = { ...current, duration: rounded }
        usePlayerStore.setState({
            playlist: updatedPlaylist,
            currentSong:
                song?.queueId === current.queueId ? { ...song, duration: rounded } : song,
        })
        void usePlayerStore.getState().syncWithBackend()
    }, [])

    const handleEnded = useCallback(() => {
        const audio = audioRef.current
        const { currentSong: song, repeatMode, playNext, setPlaying } = usePlayerStore.getState()
        if (song) tracker.finish(song.id, audio?.currentTime ?? 0)
        if (repeatMode === "one" && audio) {
            audio.currentTime = 0
            audio.play().catch(() => setPlaying(false))
        } else {
            playNext()
        }
    }, [tracker])

    // A stream URL can expire or be rejected: refetch it once per song, then
    // give up with an error instead of silently looping.
    const handleError = useCallback(async () => {
        const audio = audioRef.current
        const song = usePlayerStore.getState().currentSong
        if (!audio || !song || !audio.getAttribute("src")) return
        if (!retriedRef.current.has(song.id)) {
            retriedRef.current.add(song.id)
            await playerApi.invalidateStreamCache(song.id).catch(() => undefined)
            const result = await refetchStream()
            if (result.data?.url && usePlayerStore.getState().currentSong?.id === song.id) {
                audio.load()
                if (usePlayerStore.getState().isPlaying) {
                    audio.play().catch(() => usePlayerStore.getState().setPlaying(false))
                }
                return
            }
        }
        setIsBuffering(false)
        usePlayerStore.getState().setPlaying(false)
        toast.error(`Couldn't play "${song.title}". Try again later.`)
    }, [refetchStream])

    const handleSeek = useCallback((time: number) => {
        if (audioRef.current) {
            audioRef.current.currentTime = time
            usePlayerStore.getState().setProgress(time)
        }
    }, [])

    if (!currentSong) return null

    const isLoading = streamQuery.isLoading || isBuffering
    const isNowPlayingPage = location.pathname === "/now-playing"

    return (
        <>
            <audio
                ref={audioRef}
                src={streamUrl || undefined}
                onTimeUpdate={handleTimeUpdate}
                onLoadedMetadata={handleLoadedMetadata}
                onEnded={handleEnded}
                onError={() => void handleError()}
                onWaiting={() => setIsBuffering(true)}
                onCanPlay={() => setIsBuffering(false)}
                onPlay={() => usePlayerStore.getState().setPlaying(true)}
                onPause={() => usePlayerStore.getState().setPlaying(false)}
            >
                {/* Music streams have no caption track; lyrics are shown on Now Playing. */}
                <track kind='captions' />
            </audio>

            <AnimatePresence>
                {!isNowPlayingPage && <MiniPlayer isLoading={isLoading} onSeek={handleSeek} />}
            </AnimatePresence>
        </>
    )
}
