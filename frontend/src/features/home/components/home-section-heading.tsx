export function HomeSectionHeading({ title, subtitle }: { title: string; subtitle: string }) {
    return (
        <div className='mb-6'>
            <div className='flex items-stretch gap-3'>
                <span
                    aria-hidden='true'
                    className='bg-primary h-9 w-1 shrink-0 self-center rounded-full'
                />
                <div className='flex flex-col gap-1'>
                    <h2 className='text-fg text-2xl font-bold tracking-tight'>{title}</h2>
                    <p className='text-fg-muted text-sm'>{subtitle}</p>
                </div>
            </div>
        </div>
    )
}
