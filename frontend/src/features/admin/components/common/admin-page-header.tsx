import type { ReactNode } from "react"

interface AdminPageHeaderProps {
    title: string
    accent: string
    description: string
    actions?: ReactNode
}

export function AdminPageHeader({ title, accent, description, actions }: AdminPageHeaderProps) {
    return (
        <div className='mb-6 flex flex-wrap items-center justify-between gap-4'>
            <div>
                <h1 className='text-3xl font-bold dark:text-white'>
                    {title} <span className='text-primary'>{accent}</span>
                </h1>
                <p className='mt-1 text-sm text-fg-muted'>{description}</p>
            </div>
            {actions ? <div className='flex flex-wrap items-center gap-2'>{actions}</div> : null}
        </div>
    )
}
