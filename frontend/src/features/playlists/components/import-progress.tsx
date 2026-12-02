import { Spinner } from "@/shared/ui/spinner"

export function ImportProgress() {
    return (
        <div className='flex flex-col items-center gap-3 py-10'>
            <Spinner size='lg' className='text-primary-hover h-10 w-10' label='Importing' />
            <p className='text-ink-700 dark:text-ink-300 text-sm font-medium'>
                Importing playlist from YouTube...
            </p>
            <p className='text-ink-400 text-xs'>Large playlists can take a while.</p>
        </div>
    )
}
