import { LayoutGrid, List } from "lucide-react"

interface ViewToggleProps {
    view: "grid" | "list"
    onChange: (view: "grid" | "list") => void
}

export function ViewToggle({ view, onChange }: ViewToggleProps) {
    return (
        <div className='bg-secondary flex items-center gap-1 rounded-xl p-1 dark:bg-white/5'>
            <button
                onClick={() => onChange("grid")}
                className={`flex cursor-pointer items-center gap-2 rounded-lg px-4 py-3 text-sm font-bold transition-all ${
                    view === "grid"
                        ? "bg-white text-primary-hover shadow-sm dark:bg-white/10 dark:text-primary"
                        : "text-fg-muted hover:text-ink-700 dark:hover:text-ink-200"
                }`}
            >
                <LayoutGrid className='h-4 w-4' />
                Grid
            </button>
            <button
                onClick={() => onChange("list")}
                className={`flex cursor-pointer items-center gap-2 rounded-lg px-4 py-3 text-sm font-bold transition-all ${
                    view === "list"
                        ? "bg-white text-primary-hover shadow-sm dark:bg-white/10 dark:text-primary"
                        : "text-fg-muted hover:text-ink-700 dark:hover:text-ink-200"
                }`}
            >
                <List className='h-4 w-4' />
                List
            </button>
        </div>
    )
}
