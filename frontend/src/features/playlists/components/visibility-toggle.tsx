import { cn } from "@/shared/lib/cn"
import { FOCUS_RING } from "@/shared/lib/focus-ring"

interface VisibilityToggleProps {
    visibility: "private" | "public"
    onChange: (visibility: "private" | "public") => void
}

export function VisibilityToggle({ visibility, onChange }: VisibilityToggleProps) {
    const isPublic = visibility === "public"
    return (
        <div className='border-ink-200 bg-ink-50 flex items-center justify-between rounded-xl border px-4 py-3 dark:border-white/5 dark:bg-black'>
            <div className='flex flex-col gap-0.5'>
                <span className='text-sm font-medium dark:text-white'>
                    {isPublic ? "Public" : "Private"}
                </span>
                <span className='text-fg-muted text-xs'>
                    {isPublic
                        ? "Anyone can discover and follow this playlist"
                        : "Only you can see this playlist"}
                </span>
            </div>
            <button
                type='button'
                role='switch'
                aria-checked={isPublic}
                aria-label='Public playlist'
                onClick={() => onChange(isPublic ? "private" : "public")}
                className={cn(
                    "relative h-6 w-11 cursor-pointer rounded-full transition-colors",
                    FOCUS_RING,
                    isPublic ? "bg-emerald-500" : "bg-ink-300 dark:bg-white/10",
                )}
                title='Toggle visibility'
            >
                <span
                    className={cn(
                        "absolute top-0.5 size-5 rounded-full bg-white shadow-sm transition-all",
                        isPublic ? "left-[22px]" : "left-0.5",
                    )}
                />
            </button>
        </div>
    )
}
