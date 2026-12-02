import { cn } from "@/shared/lib/cn"
import { ListMusic, MicVocal } from "lucide-react"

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
                className='flex items-center gap-1 rounded-xl bg-gray-100 p-1 dark:bg-white/10'
            >
                {TABS.map(({ id, label, icon: Icon }) => (
                    <button
                        key={id}
                        type='button'
                        role='tab'
                        aria-selected={value === id}
                        onClick={() => onChange(id)}
                        className={cn(
                            "flex cursor-pointer items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-semibold transition-all focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                            value === id
                                ? "bg-primary-hover text-white shadow-sm"
                                : "text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-white",
                        )}
                    >
                        <Icon className='h-4 w-4' /> {label}
                    </button>
                ))}
            </div>
        </div>
    )
}
