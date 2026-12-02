import {
    FOLLOWING_SOURCE_OPTIONS,
    type FollowingSource,
} from "@/features/artists/lib/artists-page-config"
import { cn } from "@/shared/lib/cn"

interface FollowingSourceFilterProps {
    value: FollowingSource
    onChange: (value: FollowingSource) => void
}

export function FollowingSourceFilter({ value, onChange }: FollowingSourceFilterProps) {
    return (
        <div className='mb-6 flex flex-wrap items-center gap-2'>
            {FOLLOWING_SOURCE_OPTIONS.map((option) => (
                <button
                    key={option.value}
                    type='button'
                    aria-pressed={value === option.value}
                    onClick={() => onChange(option.value)}
                    className={cn(
                        "cursor-pointer rounded-lg px-3 py-1.5 text-sm font-medium transition-all",
                        value === option.value
                            ? "bg-primary-hover text-white"
                            : "border border-ink-200 bg-surface text-ink-600 hover:text-primary dark:border-white/10 dark:text-ink-300",
                    )}
                >
                    {option.label}
                </button>
            ))}
        </div>
    )
}
