import { cn } from "@/shared/lib/cn"

export interface AdminTab<T extends string> {
    value: T
    label: string
}

interface AdminSegmentedTabsProps<T extends string> {
    label: string
    tabs: AdminTab<T>[]
    value: T
    onChange: (value: T) => void
}

export function AdminSegmentedTabs<T extends string>({
    label,
    tabs,
    value,
    onChange,
}: AdminSegmentedTabsProps<T>) {
    return (
        <div
            role='group'
            aria-label={label}
            className='border-ink-200 bg-surface flex items-center gap-1 rounded-xl border p-1 dark:border-white/10'
        >
            {tabs.map((tab) => (
                <button
                    type='button'
                    key={tab.value}
                    aria-pressed={value === tab.value}
                    onClick={() => onChange(tab.value)}
                    className={cn(
                        "focus-visible:ring-ring cursor-pointer rounded-lg px-3 py-1.5 text-sm font-medium transition-all focus-visible:ring-2 focus-visible:outline-none",
                        value === tab.value
                            ? "bg-primary-hover text-white"
                            : "text-ink-600 hover:text-primary dark:text-ink-300",
                    )}
                >
                    {tab.label}
                </button>
            ))}
        </div>
    )
}
