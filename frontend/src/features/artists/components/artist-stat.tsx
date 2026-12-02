export function ArtistStat({ label, value }: { label: string; value: string }) {
    return (
        <div className='bg-ink-50 rounded-xl px-3 py-2 dark:bg-white/5'>
            <p className='text-fg-muted text-xs'>{label}</p>
            <p className='mt-0.5 truncate text-sm font-semibold dark:text-white'>{value}</p>
        </div>
    )
}
