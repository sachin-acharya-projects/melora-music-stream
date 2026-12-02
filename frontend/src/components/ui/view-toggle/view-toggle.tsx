import { cn } from "@/lib/utils"
import { LayoutGrid, List } from "lucide-react"

interface ViewToggleProps {
    view: "grid" | "list"
    onChange: (view: "grid" | "list") => void
}

export default function ViewToggle({ view, onChange }: ViewToggleProps) {
    return (
        <div
            role='group'
            aria-label='View mode'
            className='border-border bg-surface-1 inline-flex items-center gap-1 rounded-lg border p-1'
        >
            <button
                type='button'
                onClick={() => onChange("grid")}
                aria-pressed={view === "grid"}
                className={cn(
                    "focus-visible:outline-ring flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors duration-[150ms] ease-out focus-visible:outline-2 focus-visible:outline-offset-2",
                    view === "grid"
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:bg-surface-2 hover:text-foreground",
                )}
            >
                <LayoutGrid className='h-4 w-4' aria-hidden />
                Grid
            </button>
            <button
                type='button'
                onClick={() => onChange("list")}
                aria-pressed={view === "list"}
                className={cn(
                    "focus-visible:outline-ring flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors duration-[150ms] ease-out focus-visible:outline-2 focus-visible:outline-offset-2",
                    view === "list"
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:bg-surface-2 hover:text-foreground",
                )}
            >
                <List className='h-4 w-4' aria-hidden />
                List
            </button>
        </div>
    )
}
