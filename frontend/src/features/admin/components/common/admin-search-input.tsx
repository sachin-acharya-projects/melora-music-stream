import { Search } from "lucide-react"

import { cn } from "@/shared/lib/cn"

interface AdminSearchInputProps {
    value: string
    onChange: (value: string) => void
    placeholder: string
    className?: string
}

export function AdminSearchInput({
    value,
    onChange,
    placeholder,
    className,
}: AdminSearchInputProps) {
    return (
        <div className={cn("relative", className)}>
            <Search
                className='text-ink-400 absolute top-1/2 left-3 size-4 -translate-y-1/2'
                aria-hidden
            />
            <input
                type='search'
                aria-label={placeholder.replace(/\.+$/, "")}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder={placeholder}
                className='bg-surface focus:border-primary h-11 w-full rounded-xl border pr-4 pl-10 text-sm shadow-sm transition-all focus:outline-none dark:border-white/10 dark:text-white'
            />
        </div>
    )
}
