import type { LucideIcon } from "lucide-react"
import type { ReactNode } from "react"

/** Centered icon + message used for Home's "no results" / "discover" states. */
export function HomeNotice({
    icon: Icon,
    title,
    children,
}: {
    icon: LucideIcon
    title: string
    children: ReactNode
}) {
    return (
        <div className='flex flex-col items-center gap-4 pt-16 text-center'>
            <span className='flex h-20 w-20 items-center justify-center rounded-full bg-brand-100 dark:bg-brand-950'>
                <Icon className='h-9 w-9 text-primary' aria-hidden />
            </span>
            <div className='flex flex-col gap-1'>
                <h2 className='text-lg font-semibold dark:text-white'>{title}</h2>
                <p className='text-sm text-fg-muted'>{children}</p>
            </div>
        </div>
    )
}
