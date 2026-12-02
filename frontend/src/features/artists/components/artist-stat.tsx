export function ArtistStat({ label, value }: { label: string; value: string }) {
    return (
        <div className='rounded-xl bg-ink-50 px-3 py-2 dark:bg-white/5'>
            <p className='text-xs text-fg-muted'>{label}</p>
            <p className='mt-0.5 truncate text-sm font-semibold dark:text-white'>{value}</p>
        </div>
    )
}
