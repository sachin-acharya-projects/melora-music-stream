import { PlaylistArt } from "@/features/playlists/components/playlist-art"
import { PlaylistHeaderActions } from "@/features/playlists/components/playlist-header-actions"
import type { PlaylistDetailController } from "@/features/playlists/hooks/use-playlist-detail"
import { formatDuration } from "@/shared/lib/format"
import { FOCUS_RING } from "@/shared/lib/focus-ring"
import { Eye, EyeOff, Heart, Info, Users } from "lucide-react"

export function PlaylistDetailHeader({ detail }: { detail: PlaylistDetailController }) {
    const { playlist, name } = detail
    const { totalSongs, totalDuration } = detail.songs
    const followers = playlist?.follower_count ?? 0

    return (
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
                    <h1 className='m-0 text-3xl leading-none font-bold capitalize dark:text-white'>
                        {name}
                    </h1>
                    {playlist?.visibility === "public" ? (
                        <span className='flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400'>
                            <Eye className='h-3.5 w-3.5' /> Public
                        </span>
                    ) : (
                        <span className='bg-ink-100 text-ink-500 dark:text-ink-400 flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium dark:bg-white/10'>
                            <EyeOff className='h-3.5 w-3.5' /> Private
                        </span>
                    )}
                    {playlist?.is_collaborative && (
                        <span className='flex items-center gap-1 rounded-full bg-purple-100 px-2 py-0.5 text-xs font-medium text-purple-700 dark:bg-purple-950 dark:text-purple-400'>
                            <Users className='h-3.5 w-3.5' /> Collaborative
                        </span>
                    )}
                </div>
                <p className='text-fg-muted mt-1 text-sm'>
                    {totalSongs} {totalSongs === 1 ? "song" : "songs"} ·{" "}
                    {formatDuration(totalDuration)}
                    {followers > 0 && (
                        <span className='ml-2 inline-flex items-center gap-1 align-middle leading-none'>
                            <Heart className='block h-3.5 w-3.5 shrink-0' />
                            <span className='inline-flex items-center leading-none tabular-nums'>
                                {followers} {followers === 1 ? "follower" : "followers"}
                            </span>
                        </span>
                    )}
                </p>
                {playlist?.description && (
                    <>
                        <p className='text-fg-muted mt-2 line-clamp-2 max-w-xl text-sm'>
                            {playlist.description}
                        </p>
                        <button
                            type='button'
                            onClick={() => detail.setDialog("more-info")}
                            className={`bg-surface hover:border-brand-200 mt-2 flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-all dark:border-white/10 dark:text-white ${FOCUS_RING}`}
                        >
                            <Info className='h-3.5 w-3.5' /> More Info
                        </button>
                    </>
                )}

                <PlaylistHeaderActions detail={detail} />
            </div>
        </div>
    )
}
