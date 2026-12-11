import { motion } from "framer-motion"
import { useState } from "react"

import { LyricsPanel } from "@/features/player/components/lyrics-panel"
import { NowPlayingArtwork } from "@/features/player/components/now-playing/now-playing-artwork"
import { NowPlayingEmpty } from "@/features/player/components/now-playing/now-playing-empty"
import { NowPlayingProgress } from "@/features/player/components/now-playing/now-playing-progress"
import { PlaybackControls } from "@/features/player/components/now-playing/playback-controls"
import { RelatedSongs } from "@/features/player/components/now-playing/related-songs"
import {
    type SidePanelTab,
    SidePanelTabs,
} from "@/features/player/components/now-playing/side-panel-tabs"
import { UpNextList } from "@/features/player/components/now-playing/up-next-list"
import { usePlayerShortcuts } from "@/features/player/hooks/use-player-shortcuts"
import { usePlayerStore } from "@/features/player/store"
import type { PlaylistItem } from "@/features/player/types"
import { AddToPlaylistModal } from "@/features/playlists"
import { useTitle } from "@/shared/hooks/use-title"

export default function NowPlayingPage() {
    const currentSong = usePlayerStore((s) => s.currentSong)
    const isPlaying = usePlayerStore((s) => s.isPlaying)
    const [tab, setTab] = useState<SidePanelTab>("queue")
    const [addToPlaylistTarget, setAddToPlaylistTarget] = useState<PlaylistItem | null>(null)

    useTitle(currentSong ? `Playing ${currentSong.title}` : "Now Playing")
    usePlayerShortcuts()

    if (!currentSong) return <NowPlayingEmpty />

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className='mx-auto w-full max-w-6xl px-6 py-10'
        >
            <div className='grid grid-cols-1 gap-12 lg:grid-cols-2'>
                <div className='flex flex-col gap-8'>
                    <NowPlayingArtwork song={currentSong} isPlaying={isPlaying} />
                    <NowPlayingProgress />
                    <PlaybackControls />
                </div>

                <div className='flex flex-col gap-6'>
                    <SidePanelTabs value={tab} onChange={setTab} />
                    {tab === "lyrics" ? (
                        <LyricsPanel song={currentSong} />
                    ) : (
                        <>
                            <UpNextList onAddToPlaylist={setAddToPlaylistTarget} />
                            <RelatedSongs songId={currentSong.id} />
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
