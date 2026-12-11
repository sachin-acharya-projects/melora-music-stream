import { PlaylistCardArt } from "@/features/playlists/components/playlist-card-art"
import { PlaylistCardInfo } from "@/features/playlists/components/playlist-card-info"
import { PlaylistCardRenameForm } from "@/features/playlists/components/playlist-card-rename-form"
import type { PlaylistCollectionController } from "@/features/playlists/hooks/use-playlist-collection"
import type { Playlist } from "@/shared/types"

interface PlaylistCardProps {
    playlist: Playlist
    collection: PlaylistCollectionController
    onFollow?: (playlistId: string) => Promise<unknown>
    isFollowing?: boolean
}

export function PlaylistCard({ playlist, collection, onFollow, isFollowing }: PlaylistCardProps) {
    return (
        <div className='group border-ink-200 bg-surface hover:border-brand-300 relative rounded-2xl border shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg dark:border-white/10'>
            {/* Stretched button: the whole card opens the playlist. */}
            <button
                type='button'
                onClick={() => collection.openPlaylist(playlist.id)}
                aria-label={`Open ${playlist.name}`}
                className='focus-visible:ring-ring absolute inset-0 cursor-pointer rounded-2xl focus-visible:ring-2 focus-visible:outline-none'
            />
            <PlaylistCardArt
                playlist={playlist}
                collection={collection}
                onFollow={onFollow}
                isFollowing={isFollowing}
            />
            <div className='pointer-events-none relative p-3 [&_button]:pointer-events-auto [&_form]:pointer-events-auto'>
                {collection.editingId === playlist.id ? (
                    <PlaylistCardRenameForm
                        initialName={playlist.name}
                        onSubmit={(name) => collection.submitRename(playlist.id, name)}
                        onCancel={collection.cancelRename}
                    />
                ) : (
                    <PlaylistCardInfo playlist={playlist} collection={collection} />
                )}
            </div>
        </div>
    )
}
