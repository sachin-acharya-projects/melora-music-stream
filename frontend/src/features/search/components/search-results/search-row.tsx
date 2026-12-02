import type { LucideIcon } from "lucide-react"
import type { ReactNode } from "react"

export function SearchRow({
    title,
    icon: Icon,
    children,
}: {
    title: string
    icon: LucideIcon
    children: ReactNode
}) {
    return (
        <section>
            <div className='mb-4 flex items-center gap-2'>
                <Icon className='text-primary h-5 w-5' />
                <h2 className='text-lg font-bold dark:text-white'>{title}</h2>
            </div>
            <div
                className='flex gap-5 overflow-x-auto px-1 py-2'
                style={{ scrollbarWidth: "none" }}
            >
                {children}
            </div>
        </section>
    )
}
