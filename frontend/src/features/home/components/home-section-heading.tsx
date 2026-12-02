export function HomeSectionHeading({ title, subtitle }: { title: string; subtitle: string }) {
    return (
        <div className='mb-6'>
            <div className='flex items-stretch gap-3'>
                <span
                    aria-hidden='true'
                    className='h-9 w-1 shrink-0 self-center rounded-full bg-primary'
                />
                <div className='flex flex-col gap-1'>
                    <h2 className='text-2xl font-bold tracking-tight text-gray-900 dark:text-white'>
                        {title}
                    </h2>
                    <p className='text-sm text-fg-muted'>{subtitle}</p>
                </div>
            </div>
        </div>
    )
}
