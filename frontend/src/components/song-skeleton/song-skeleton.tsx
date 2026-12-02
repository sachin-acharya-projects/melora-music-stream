interface SongSkeletonProps {
    view?: "grid" | "list"
}

export default function SongSkeleton({ view = "grid" }: SongSkeletonProps) {
    if (view === "list") {
        return (
            <div className='bg-card border-border flex animate-pulse items-center gap-4 rounded-xl border p-2'>
                <div className='bg-surface-3 h-14 w-24 shrink-0 rounded-lg' />
                <div className='flex flex-1 flex-col gap-2'>
                    <div className='bg-surface-3 h-4 w-1/3 rounded' />
                    <div className='bg-surface-3 h-3 w-1/4 rounded' />
                </div>
                <div className='bg-surface-3 mr-2 h-4 w-12 rounded' />
            </div>
        )
    }

    return (
        <div className='bg-card border-border animate-pulse overflow-hidden rounded-xl border'>
            <div className='bg-surface-3 aspect-video w-full' />
            <div className='flex flex-col gap-2 p-3'>
                <div className='bg-surface-3 h-4 w-3/4 rounded' />
                <div className='bg-surface-3 h-3 w-1/2 rounded' />
            </div>
        </div>
    )
}
