import { toast } from "react-toastify"

import { withCreatedAt } from "@/features/home/lib/song-mappers"
import { usePlayerStore } from "@/features/player"
import { searchApi, type SearchTopResult } from "@/features/search"
import { MESSAGES } from "@/shared/lib/messages"
import type { Song } from "@/shared/types"

/** Turns search hits (songs, collections, artists, top result) into playback. */
export function useSearchPlayback() {
    const setPlaylist = usePlayerStore((s) => s.setPlaylist)

    const playSongs = (songs: Song[], index: number, context?: string) => {
        setPlaylist(songs.map(withCreatedAt), index, context ?? null)
    }

    const playCollection = async (playlistId: string): Promise<Song[]> => {
        try {
            const tracks = await searchApi.getSearchTracks(playlistId)
            if (tracks.length > 0) playSongs(tracks, 0)
            return tracks
        } catch {
            toast.error(MESSAGES.SEARCH_PLAY_FAILED)
            return []
        }
    }

    const playArtist = async (name: string) => {
        try {
            const result = await searchApi.search(name)
            const artistSongs = result.songs ?? []
            if (artistSongs.length > 0) playSongs(artistSongs, 0)
        } catch {
            toast.error(MESSAGES.SEARCH_PLAY_FAILED)
        }
    }

    const playTopResult = (top: SearchTopResult) => {
        if (top.type === "song" || top.type === "video") {
            if (top.id) {
                playSongs(
                    [
                        {
                            id: top.id,
                            title: top.title ?? "",
                            uploader: top.uploader ?? "",
                            thumbnail: top.thumbnail ?? "",
                            duration: top.duration ?? 0,
                            created_at: "",
                        },
                    ],
                    0,
                )
            }
            return
        }
        if (top.type === "artist" && top.name) {
            void playArtist(top.name)
            return
        }
        const playlistId = top.audio_playlist_id ?? top.id
        if (playlistId) void playCollection(playlistId)
    }

    return { playSongs, playCollection, playArtist, playTopResult }
}
