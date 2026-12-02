export function ArtistStat({ label, value }: { label: string; value: string }) {
    return (
        <div className='rounded-xl bg-gray-50 px-3 py-2 dark:bg-white/5'>
            <p className='text-xs text-gray-500 dark:text-gray-400'>{label}</p>
            <p className='mt-0.5 truncate text-sm font-semibold dark:text-white'>{value}</p>
        </div>
    )
}
