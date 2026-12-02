import { useTitle } from "@/shared/hooks/use-title"
import { formatDuration } from "@/shared/lib/format"
import { playlistService } from "@/features/playlists"
import { useQuery } from "@tanstack/react-query"
import { isAxiosError } from "axios"
import { Link, useParams } from "react-router-dom"
import { Music2 } from "lucide-react"
import { ErrorState } from "@/shared/ui/error-state"
import { Spinner } from "@/shared/ui/spinner"
import { SharedSongItem } from "@/features/sharing/components/shared-song-item"

export default function SharedPlaylistPage() {
    useTitle("Shared Playlist")
    const { token = "" } = useParams<{ token: string }>()

    const {
        data: playlist,
        isLoading,
        isError,
        error,
        refetch,
    } = useQuery({
        queryKey: ["shared-playlist", token],
        queryFn: () => playlistService.getSharedPlaylist(token),
        enabled: !!token,
        retry: false,
    })

    const songs = playlist?.songs ?? []
    const totalDuration = songs.reduce((acc, s) => acc + (s.duration || 0), 0) || 0

    if (isLoading) {
        return (
            <div className='flex min-h-screen items-center justify-center'>
                <Spinner size='lg' />
            </div>
        )
    }

    // A share link that is unknown/revoked is "not found"; anything else
    // (network, server) is a transient error the user can retry.
    const status = isAxiosError(error) ? error.response?.status : undefined
    const isNotFound = !isError || (status !== undefined && status >= 400 && status < 500)

    if (isError && !isNotFound) {
        return (
            <div className='flex min-h-screen items-center justify-center px-4'>
                <ErrorState title="Couldn't load this playlist" onRetry={() => void refetch()} />
            </div>
        )
    }

    if (isError || !playlist) {
        return (
            <div className='flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center'>
                <Music2 className='h-12 w-12 text-red-500' />
                <h1 className='text-2xl font-bold text-gray-900 dark:text-white'>
                    Playlist not found
                </h1>
                <p className='max-w-md text-gray-500 dark:text-gray-400'>
                    This share link is invalid or has been revoked by the owner.
                </p>
                <Link
                    to='/'
                    className='rounded-lg bg-red-500 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-red-600'
                >
                    Go to Melora
                </Link>
            </div>
        )
    }

    return (
        <div className='mx-auto flex min-h-screen w-full max-w-3xl flex-col px-4 py-10'>
            <header className='mb-8'>
                <h1 className='text-3xl font-bold text-gray-900 dark:text-white'>
                    {playlist.name}
                </h1>
                <p className='mt-1 text-sm text-gray-500 dark:text-gray-400'>
                    {songs.length} {songs.length === 1 ? "song" : "songs"} ·{" "}
                    {formatDuration(totalDuration)}
                </p>
            </header>

            <ul className='flex flex-col gap-1'>
                {songs.map((song, index) => (
                    <SharedSongItem key={song.id} song={song} position={index + 1} />
                ))}
            </ul>

            {songs.length === 0 && (
                <p className='text-center text-sm text-gray-500 dark:text-gray-400'>
                    This playlist is empty.
                </p>
            )}

            <footer className='mt-10 text-center text-xs text-gray-400 dark:text-gray-600'>
                <Link to='/' className='hover:text-gray-600 dark:hover:text-gray-300'>
                    Shared via Melora
                </Link>
            </footer>
        </div>
    )
}
