import { PlaylistArt } from "@/features/playlists/components/playlist-art"
import { PlaylistMoreMenu } from "@/features/playlists/components/playlist-more-menu"
import type { PlaylistCollectionController } from "@/features/playlists/hooks/use-playlist-collection"
import { cn } from "@/shared/lib/cn"
import { FOCUS_RING } from "@/shared/lib/focus-ring"
import type { Playlist } from "@/shared/types"
import { Check, Edit2, Heart, Loader2, MoreHorizontal, Play, Trash2 } from "lucide-react"

interface PlaylistCardArtProps {
    playlist: Playlist
    collection: PlaylistCollectionController
    onFollow?: (playlistId: string) => Promise<unknown>
    isFollowing?: boolean
}

const GLASS =
    "pointer-events-auto flex h-9 cursor-pointer items-center justify-center rounded-full bg-white/20 text-white shadow-lg backdrop-blur-md transition-transform hover:scale-110"

export function PlaylistCardArt({
    playlist,
    collection,
    onFollow,
    isFollowing,
}: PlaylistCardArtProps) {
    const isOwned = playlist.is_owner === true
    const canFollow = !isOwned && !!onFollow
    const selected = collection.isSelected(playlist.id)

    return (
        // pointer-events-none lets clicks on the artwork reach the card's
        // stretched "open" button underneath; real buttons opt back in.
        <div className='pointer-events-none relative aspect-square overflow-hidden rounded-t-2xl'>
            <PlaylistArt playlist={playlist} className='h-full w-full' />

            {isOwned && (
                <button
                    type='button'
                    onClick={() => collection.toggleSelect(playlist.id)}
                    title={selected ? "Deselect" : "Select"}
                    aria-label={`${selected ? "Deselect" : "Select"} ${playlist.name}`}
                    aria-pressed={selected}
                    className={cn(
                        "pointer-events-auto absolute top-2 left-2 z-10 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border-2 shadow-lg transition-all",
                        FOCUS_RING,
                        selected
                            ? "border-primary-hover bg-primary-hover text-white opacity-100"
                            : "hover:border-primary-hover hover:bg-primary-hover border-white/70 bg-black/40 text-white opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 max-md:opacity-100",
                    )}
                >
                    {selected && <Check className='h-4 w-4' />}
                </button>
            )}

            <div className='absolute inset-0 flex items-center justify-center gap-2 bg-black/40 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 max-md:opacity-100'>
                <button
                    type='button'
                    onClick={() => void collection.playAll(playlist)}
                    className={cn(
                        "bg-primary-hover pointer-events-auto flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-white shadow-lg transition-transform hover:scale-110",
                        FOCUS_RING,
                    )}
                    title='Play All'
                    aria-label={`Play ${playlist.name}`}
                >
                    <Play className='h-5 w-5 translate-x-0.5 fill-current' />
                </button>
                {isOwned && (
                    <>
                        <button
                            type='button'
                            onClick={() => collection.startRename(playlist.id)}
                            className={cn(GLASS, "w-9", FOCUS_RING)}
                            title='Rename'
                            aria-label={`Rename ${playlist.name}`}
                        >
                            <Edit2 className='h-4 w-4' />
                        </button>
                        <button
                            type='button'
                            onClick={() => collection.requestDelete(playlist)}
                            className={cn(GLASS, "w-9", FOCUS_RING)}
                            title='Delete'
                            aria-label={`Delete ${playlist.name}`}
                        >
                            <Trash2 className='h-4 w-4' />
                        </button>
                    </>
                )}
                {canFollow && (
                    <button
                        type='button'
                        onClick={() => void onFollow?.(playlist.id)}
                        disabled={isFollowing}
                        aria-pressed={!!playlist.is_following}
                        className={cn(
                            GLASS,
                            "gap-1.5 px-3 text-sm font-medium disabled:opacity-60",
                            FOCUS_RING,
                        )}
                        title={playlist.is_following ? "Unfollow" : "Follow"}
                    >
                        {isFollowing ? (
                            <Loader2 className='h-4 w-4 animate-spin' />
                        ) : (
                            <Heart
                                className={cn(
                                    "h-4 w-4",
                                    playlist.is_following && "fill-primary text-primary",
                                )}
                            />
                        )}
                        {playlist.is_following ? "Following" : "Follow"}
                    </button>
                )}
            </div>

            {isOwned && (
                <PlaylistMoreMenu
                    playlist={playlist}
                    menu={collection.menu}
                    trigger={
                        <button
                            type='button'
                            className={cn(
                                "pointer-events-auto absolute top-2 right-2 z-10 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-black/50 text-white opacity-0 shadow-lg backdrop-blur-sm transition-all group-focus-within:opacity-100 group-hover:opacity-100 hover:bg-black/70 max-md:opacity-100",
                                FOCUS_RING,
                            )}
                            title='More options'
                            aria-label={`More options for ${playlist.name}`}
                        >
                            <MoreHorizontal className='h-4 w-4' />
                        </button>
                    }
                />
            )}
        </div>
    )
}
