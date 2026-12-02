import type { ReactNode } from "react"

interface AdminListRowProps {
    media: ReactNode
    title: ReactNode
    badges?: ReactNode
    subtitle: ReactNode
    actions?: ReactNode
}

export function AdminListRow({ media, title, badges, subtitle, actions }: AdminListRowProps) {
    return (
        <li className='flex flex-wrap items-center gap-4 px-4 py-3 transition-colors hover:bg-black/5 dark:hover:bg-white/5'>
            {media}
            <div className='min-w-0 flex-1'>
                <div className='flex items-center gap-2'>
                    <p className='truncate font-semibold dark:text-white'>{title}</p>
                    {badges}
                </div>
                <p className='truncate text-sm text-fg-muted'>{subtitle}</p>
            </div>
            {actions ? <div className='flex items-center gap-1'>{actions}</div> : null}
        </li>
    )
}
