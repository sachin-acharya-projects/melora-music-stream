import { PlaylistManageMenu } from "@/features/playlists/components/playlist-manage-menu"
import { PlaylistMoreMenu } from "@/features/playlists/components/playlist-more-menu"
import type { PlaylistDetailController } from "@/features/playlists/hooks/use-playlist-detail"
import { OUTLINE_BUTTON } from "@/features/playlists/lib/styles"
import { cn } from "@/shared/lib/cn"
import { FOCUS_RING } from "@/shared/lib/focus-ring"
import { Heart, Loader2, MoreHorizontal, Play, Plus, RefreshCw, Shuffle } from "lucide-react"

export function PlaylistHeaderActions({ detail }: { detail: PlaylistDetailController }) {
    const { playlist, canEdit, isOwner } = detail
    const isEmpty = detail.songs.songs.length === 0

    return (
        <div className='mt-4 flex flex-wrap items-center gap-2'>
            <button
                type='button'
                onClick={() => detail.play(0)}
                disabled={isEmpty}
                className={cn(
                    "bg-primary-hover hover:bg-primary-active flex h-10 cursor-pointer items-center gap-2 rounded-xl px-4 text-sm font-medium text-white transition-colors disabled:cursor-not-allowed disabled:opacity-50",
                    FOCUS_RING,
                )}
            >
                <Play className='h-4 w-4 translate-x-0.5 fill-current' /> Play
            </button>
            <button
                type='button'
                onClick={detail.shuffle}
                disabled={isEmpty}
                className={OUTLINE_BUTTON}
            >
                <Shuffle className='h-4 w-4' /> Shuffle
            </button>
            {canEdit && (
                <button
                    type='button'
                    onClick={() => detail.setDialog("search-add")}
                    className={OUTLINE_BUTTON}
                >
                    <Plus className='h-4 w-4' /> Add Songs
                </button>
            )}

            {canEdit && playlist?.source_url && (
                <button
                    type='button'
                    onClick={() => void detail.sync()}
                    disabled={detail.isSyncing}
                    title='Fetch new songs from the source URL'
                    className={OUTLINE_BUTTON}
                >
                    {detail.isSyncing ? (
                        <Loader2 className='h-4 w-4 animate-spin' />
                    ) : (
                        <RefreshCw className='h-4 w-4' />
                    )}
                    Sync
                </button>
            )}

            {!isOwner && playlist?.is_following !== undefined && (
                <button
                    type='button'
                    onClick={() => void detail.follow()}
                    disabled={detail.isFollowPending}
                    aria-pressed={playlist.is_following}
                    className={cn(
                        OUTLINE_BUTTON,
                        playlist.is_following &&
                            "border-brand-200 bg-primary-soft text-primary-hover hover:bg-brand-100 dark:border-brand-900 dark:bg-brand-950 dark:text-brand-400",
                    )}
                >
                    {detail.isFollowPending ? (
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

            {canEdit && <PlaylistManageMenu detail={detail} />}

            {isOwner && playlist && (
                <PlaylistMoreMenu
                    playlist={playlist}
                    menu={detail.menu}
                    trigger={
                        <button type='button' className={OUTLINE_BUTTON} title='More options'>
                            <MoreHorizontal className='h-4 w-4' /> More
                        </button>
                    }
                />
            )}
        </div>
    )
}
