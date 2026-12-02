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
            <span className='bg-brand-100 dark:bg-brand-950 flex h-20 w-20 items-center justify-center rounded-full'>
                <Icon className='text-primary h-9 w-9' aria-hidden />
            </span>
            <div className='flex flex-col gap-1'>
                <h2 className='text-lg font-semibold dark:text-white'>{title}</h2>
                <p className='text-fg-muted text-sm'>{children}</p>
            </div>
        </div>
    )
}
