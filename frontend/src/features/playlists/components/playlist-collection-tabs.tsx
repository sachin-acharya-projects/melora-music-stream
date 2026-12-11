import { type PlaylistsTab, TAB_LABELS } from "@/features/playlists/lib/tabs"
import { cn } from "@/shared/lib/cn"
import { FOCUS_RING } from "@/shared/lib/focus-ring"

interface PlaylistCollectionTabsProps {
    view: PlaylistsTab
    onTabChange: (tab: PlaylistsTab) => void
}

export function PlaylistCollectionTabs({ view, onTabChange }: PlaylistCollectionTabsProps) {
    return (
        <div
            role='tablist'
            aria-label='Playlist collections'
            className='border-ink-200 bg-surface flex shrink-0 items-center gap-1 rounded-xl border p-1 whitespace-nowrap dark:border-white/10'
        >
            {(Object.keys(TAB_LABELS) as PlaylistsTab[]).map((tab) => (
                <button
                    key={tab}
                    type='button'
                    role='tab'
                    aria-selected={view === tab}
                    onClick={() => onTabChange(tab)}
                    className={cn(
                        "cursor-pointer rounded-lg px-4 py-2 text-sm font-medium transition-all",
                        FOCUS_RING,
                        view === tab
                            ? "bg-primary-hover text-white"
                            : "text-ink-600 hover:text-primary dark:text-ink-300",
                    )}
                >
                    {TAB_LABELS[tab].tab}
                </button>
            ))}
        </div>
    )
}
