import { useThemeStore } from "@/hooks/useTheme"
import { useTitle } from "@/hooks/useTitle"
import { formatDuration } from "@/lib/utils"
import { playlistService } from "@/services/playlist.service"
import { useQuery } from "@tanstack/react-query"
import { Link, useParams } from "react-router-dom"
import { Loader2, Music2 } from "lucide-react"

export default function SharedPlaylist() {
    useTitle("Shared Playlist")
    useThemeStore((state) => state.mode)
    const { token = "" } = useParams<{ token: string }>()

    const {
        data: playlist,
        isLoading,
        isError,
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
                <Loader2 className='text-primary h-8 w-8 animate-spin' aria-hidden />
            </div>
        )
    }

    if (isError || !playlist) {
        return (
            <div className='flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center'>
                <span className='bg-primary-soft text-primary flex h-16 w-16 items-center justify-center rounded-full'>
                    <Music2 className='h-8 w-8' aria-hidden />
                </span>
                <h1 className='text-foreground text-2xl font-bold tracking-tight'>
                    Playlist not found
                </h1>
                <p className='text-muted-foreground max-w-md text-sm'>
                    This share link is invalid or has been revoked by the owner.
                </p>
                <Link
                    to='/'
                    className='bg-primary text-primary-foreground hover:bg-primary-hover rounded-md px-5 py-2 text-sm font-medium transition-colors duration-[150ms]'
                >
                    Go to Melora
                </Link>
            </div>
        )
    }

    return (
        <div className='max-w-narrow mx-auto flex min-h-screen w-full flex-col px-4 py-10'>
            <header className='mb-8'>
                <h1 className='text-foreground text-3xl font-bold tracking-tight'>
                    {playlist.name}
                </h1>
                <p className='text-muted-foreground mt-1 text-sm'>
                    {songs.length} {songs.length === 1 ? "song" : "songs"} ·{" "}
                    {formatDuration(totalDuration)}
                </p>
            </header>

            <ul className='flex flex-col gap-1'>
                {songs.map((song, index) => (
                    <li
                        key={song.id}
                        className='hover:bg-surface-2 flex items-center gap-3 rounded-lg px-3 py-2 transition-colors duration-[150ms]'
                    >
                        <span className='text-muted-foreground w-6 shrink-0 text-center text-sm'>
                            {index + 1}
                        </span>
                        {song.thumbnail ? (
                            <img
                                src={song.thumbnail}
                                alt={song.title || song.id}
                                loading='lazy'
                                decoding='async'
                                referrerPolicy='no-referrer'
                                className='h-12 w-12 shrink-0 rounded-md object-cover'
                            />
                        ) : (
                            <div className='bg-surface-3 text-muted-foreground flex h-12 w-12 shrink-0 items-center justify-center rounded-md'>
                                <Music2 className='h-5 w-5' aria-hidden />
                            </div>
                        )}
                        <div className='min-w-0 flex-1'>
                            <p className='text-foreground truncate text-sm font-medium'>
                                {song.title || "Untitled"}
                            </p>
                            {song.uploader && (
                                <p className='text-muted-foreground truncate text-xs'>
                                    {song.uploader}
                                </p>
                            )}
                        </div>
                        <span className='text-muted-foreground shrink-0 text-xs'>
                            {formatDuration(song.duration)}
                        </span>
                    </li>
                ))}
            </ul>

            {songs.length === 0 && (
                <p className='text-muted-foreground text-center text-sm'>This playlist is empty.</p>
            )}

            <footer className='mt-10 text-center text-xs'>
                <Link
                    to='/'
                    className='text-muted-foreground hover:text-foreground transition-colors duration-[150ms]'
                >
                    Shared via Melora
                </Link>
            </footer>
        </div>
    )
}
