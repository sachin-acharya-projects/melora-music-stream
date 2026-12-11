export function PlayingBars() {
    return (
        <div className='absolute inset-0 flex items-center justify-center bg-black/20'>
            <div className='flex h-4 items-end gap-0.5' aria-hidden>
                <div className='animate-music-bar-1 w-1 bg-white' />
                <div className='animate-music-bar-2 w-1 bg-white' />
                <div className='animate-music-bar-3 w-1 bg-white' />
            </div>
        </div>
    )
}
