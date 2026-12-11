import { Music2 } from "lucide-react"

export function NowPlayingEmpty() {
    return (
        <div className='flex min-h-[70vh] flex-col items-center justify-center gap-4 text-center'>
            <div className='bg-ink-100 rounded-full p-8 dark:bg-white/5'>
                <Music2 className='text-ink-400 h-16 w-12' />
            </div>
            <h2 className='text-2xl font-bold dark:text-white'>No music playing</h2>
            <p className='text-ink-500'>
                Select a song from search or your playlists to start listening.
            </p>
        </div>
    )
}
