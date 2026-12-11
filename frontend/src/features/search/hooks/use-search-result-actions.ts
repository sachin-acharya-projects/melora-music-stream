import { useState } from "react"

import { topResultKey, topResultToSong } from "@/features/search/lib/top-result"
import type { SearchTopResult } from "@/features/search/types"
import type { Song } from "@/shared/types"

interface Options {
    onPlayTopResult: (top: SearchTopResult) => void
    onPlayCollection: (playlistId: string) => Promise<Song[]>
    onPlayArtist: (name: string) => Promise<void>
    onQueueSongs: (songs: Song[]) => void
}

/**
 * Controller for the search results: one in-flight "playing key" so only a
 * single collection/artist resolves at a time, plus the add-to-playlist target.
 */
export function useSearchResultActions({
    onPlayTopResult,
    onPlayCollection,
    onPlayArtist,
    onQueueSongs,
}: Options) {
    const [playingKey, setPlayingKey] = useState<string | null>(null)
    const [playlistTarget, setPlaylistTarget] = useState<Song[] | null>(null)

    const withKey = async <T>(key: string, run: () => Promise<T>): Promise<T> => {
        setPlayingKey(key)
        try {
            return await run()
        } finally {
            setPlayingKey(null)
        }
    }

    const playCollection = async (key: string, playlistId: string | null) => {
        if (!playlistId || playingKey) return
        await withKey(key, () => onPlayCollection(playlistId))
    }

    const playArtist = async (key: string, name: string) => {
        if (!name || playingKey) return
        await withKey(key, () => onPlayArtist(name))
    }

    const playTop = (top: SearchTopResult) => {
        if (playingKey) return
        onPlayTopResult(top)
    }

    const resolveTopTracks = async (key: string, top: SearchTopResult): Promise<Song[]> => {
        if (top.type === "song" || top.type === "video") {
            const song = topResultToSong(top)
            return song ? [song] : []
        }
        if (top.type === "artist") return []
        const playlistId = top.audio_playlist_id ?? top.id
        if (!playlistId) return []
        return withKey(key, () => onPlayCollection(playlistId))
    }

    const queueTop = async (top: SearchTopResult) => {
        if (playingKey || top.type === "artist") return
        const tracks = await resolveTopTracks(topResultKey("queue", top), top)
        if (tracks.length > 0) onQueueSongs(tracks)
    }

    const addTopToPlaylist = async (top: SearchTopResult) => {
        if (playingKey || top.type === "artist") return
        const tracks = await resolveTopTracks(topResultKey("pl", top), top)
        if (tracks.length > 0) setPlaylistTarget(tracks)
    }

    return {
        playingKey,
        playlistTarget,
        setPlaylistTarget,
        playCollection,
        playArtist,
        playTop,
        queueTop,
        addTopToPlaylist,
    }
}
