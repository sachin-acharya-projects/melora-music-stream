import type { PlaylistDetailController } from "@/features/playlists/hooks/use-playlist-detail"
import { cn } from "@/shared/lib/cn"
import { FOCUS_RING } from "@/shared/lib/focus-ring"
import { SortSelect, type SortSelectOption } from "@/shared/ui/sort-select"
import { ViewToggle } from "@/shared/ui/view-toggle"
import { LayoutList, Search } from "lucide-react"

const SONG_SORT_OPTIONS: SortSelectOption[] = [
    { value: "position:asc", label: "Manual order" },
    { value: "created_at:desc", label: "Recently added" },
    { value: "title:asc", label: "Title A–Z" },
    { value: "title:desc", label: "Title Z–A" },
    { value: "uploader:asc", label: "Artist A–Z" },
    { value: "uploader:desc", label: "Artist Z–A" },
    { value: "duration:asc", label: "Duration ↑" },
    { value: "duration:desc", label: "Duration ↓" },
]

export function PlaylistDetailToolbar({ detail }: { detail: PlaylistDetailController }) {
    const { preferences } = detail
    return (
        <div className='mb-6 flex flex-wrap items-center justify-between gap-4'>
            <div className='relative'>
                <Search className='text-ink-400 absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2' />
                <input
                    type='search'
                    aria-label='Search in this playlist'
                    value={detail.search}
                    onChange={(e) => detail.setSearch(e.target.value)}
                    placeholder='Search in this playlist...'
                    className='bg-surface focus:border-primary h-11 w-64 rounded-xl border pr-4 pl-10 text-sm shadow-sm transition-all focus:outline-none dark:border-white/10 dark:text-white'
                />
            </div>

            <div className='flex items-center gap-3'>
                <SortSelect
                    value={preferences.sort}
                    onChange={(value) => {
                        preferences.setSort(value)
                        detail.songs.setPage(1)
                    }}
                    options={SONG_SORT_OPTIONS}
                />
                <button
                    type='button'
                    onClick={preferences.togglePaginated}
                    aria-pressed={!preferences.isPaginated}
                    className={cn(
                        "flex h-11 cursor-pointer items-center gap-2 rounded-xl border px-4 text-sm font-medium shadow-sm transition-all",
                        FOCUS_RING,
                        !preferences.isPaginated
                            ? "border-primary bg-primary dark:bg-primary-hover text-white"
                            : "border-ink-200 bg-surface text-ink-700 hover:border-brand-200 dark:border-white/10 dark:text-white",
                    )}
                    title={
                        preferences.isPaginated
                            ? "Disable pagination to view all songs"
                            : "Enable pagination"
                    }
                >
                    <LayoutList className='h-4 w-4' />
                    <span>{preferences.isPaginated ? "Paginated" : "Show All"}</span>
                </button>
                <ViewToggle view={preferences.viewMode} onChange={preferences.setViewMode} />
            </div>
        </div>
    )
}
