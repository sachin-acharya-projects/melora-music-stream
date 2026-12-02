import type { ArtistTab } from "@/features/artists/hooks/use-artist-profile"
import { cn } from "@/shared/lib/cn"
import { formatDuration } from "@/shared/lib/format"

interface ArtistTabBarProps {
    tab: ArtistTab
    onTabChange: (tab: ArtistTab) => void
    songCount: number
    totalDuration: number
}

const TABS: ArtistTab[] = ["songs", "albums"]

export function ArtistTabBar({ tab, onTabChange, songCount, totalDuration }: ArtistTabBarProps) {
    return (
        <div className='sticky top-22 z-40 -mx-4 mb-4 border-y border-ink-100 bg-white/90 px-4 py-3 backdrop-blur-sm dark:border-white/5 dark:bg-black/90'>
            <div
                role='tablist'
                aria-label='Artist content'
                className='inline-flex items-center gap-1 rounded-xl border border-ink-200 bg-surface p-1 dark:border-white/10'
            >
                {TABS.map((t) => (
                    <button
                        key={t}
                        type='button'
                        role='tab'
                        aria-selected={tab === t}
                        onClick={() => onTabChange(t)}
                        className={cn(
                            "cursor-pointer rounded-lg px-4 py-2 text-sm font-medium transition-all",
                            tab === t
                                ? "bg-primary-hover text-white"
                                : "text-ink-600 hover:text-primary dark:text-ink-300",
                        )}
                    >
                        {t === "songs" ? `Songs (${songCount})` : "Albums"}
                    </button>
                ))}
            </div>
            <p className='mt-2 text-xs text-ink-400'>
                {songCount} {songCount === 1 ? "song" : "songs"} · {formatDuration(totalDuration)}
            </p>
        </div>
    )
}
