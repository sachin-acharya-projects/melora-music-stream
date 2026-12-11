import { ListMusic, MicVocal } from "lucide-react"

import { cn } from "@/shared/lib/cn"

export type SidePanelTab = "queue" | "lyrics"

const TABS = [
    { id: "queue", label: "Up Next", icon: ListMusic },
    { id: "lyrics", label: "Lyrics", icon: MicVocal },
] as const

export function SidePanelTabs({
    value,
    onChange,
}: {
    value: SidePanelTab
    onChange: (tab: SidePanelTab) => void
}) {
    return (
        <div className='flex items-center justify-between gap-2 border-b pb-4 dark:border-white/10'>
            <div
                role='tablist'
                aria-label='Now playing panel'
                className='bg-ink-100 flex items-center gap-1 rounded-xl p-1 dark:bg-white/10'
            >
                {TABS.map(({ id, label, icon: Icon }) => (
                    <button
                        key={id}
                        type='button'
                        role='tab'
                        aria-selected={value === id}
                        onClick={() => onChange(id)}
                        className={cn(
                            "focus-visible:ring-ring flex cursor-pointer items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-semibold transition-all focus-visible:ring-2 focus-visible:outline-none",
                            value === id
                                ? "bg-primary-hover text-white shadow-sm"
                                : "text-fg-muted hover:text-ink-800 dark:hover:text-white",
                        )}
                    >
                        <Icon className='size-4' /> {label}
                    </button>
                ))}
            </div>
        </div>
    )
}
