import { cn } from "@/shared/lib/cn"
import { Search } from "lucide-react"

interface AdminSearchInputProps {
    value: string
    onChange: (value: string) => void
    placeholder: string
    className?: string
}

export function AdminSearchInput({ value, onChange, placeholder, className }: AdminSearchInputProps) {
    return (
        <div className={cn("relative", className)}>
            <Search
                className='absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-400'
                aria-hidden
            />
            <input
                type='search'
                aria-label={placeholder.replace(/\.+$/, "")}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder={placeholder}
                className='h-11 w-full rounded-xl border bg-surface pr-4 pl-10 text-sm shadow-sm transition-all focus:border-primary focus:outline-none dark:border-white/10 dark:text-white'
            />
        </div>
    )
}
