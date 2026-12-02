import { cn } from "@/shared/lib/cn"
import { SortSelect, type SortSelectOption } from "@/shared/ui/sort-select"
import { ViewToggle } from "@/shared/ui/view-toggle"
import { LayoutList, Search } from "lucide-react"
import type { ComponentProps } from "react"

type ViewMode = ComponentProps<typeof ViewToggle>["view"]

const SONG_SORT_OPTIONS: SortSelectOption[] = [
    { value: "title:asc", label: "Title A–Z" },
    { value: "title:desc", label: "Title Z–A" },
    { value: "uploader:asc", label: "Artist A–Z" },
    { value: "uploader:desc", label: "Artist Z–A" },
    { value: "duration:asc", label: "Duration ↑" },
    { value: "duration:desc", label: "Duration ↓" },
    { value: "created_at:desc", label: "Recently added" },
]

interface SongBrowserToolbarProps {
    search: string
    onSearchChange: (value: string) => void
    sort: string
    onSortChange: (value: string) => void
    isPaginated: boolean
    onTogglePaginated: () => void
    viewMode: ViewMode
    onViewModeChange: (mode: ViewMode) => void
}

export function SongBrowserToolbar({
    search,
    onSearchChange,
    sort,
    onSortChange,
    isPaginated,
    onTogglePaginated,
    viewMode,
    onViewModeChange,
}: SongBrowserToolbarProps) {
    return (
        <div className='mb-5 flex flex-wrap items-center justify-between gap-4'>
            <div className='relative'>
                <Search className='absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-400' />
                <input
                    type='text'
                    aria-label='Search songs'
                    value={search}
                    onChange={(e) => onSearchChange(e.target.value)}
                    placeholder='Search songs...'
                    className='h-11 w-64 rounded-xl border bg-surface pr-4 pl-10 text-sm shadow-sm transition-all focus:border-primary focus:outline-none dark:border-white/10 dark:text-white'
                />
            </div>

            <div className='flex items-center gap-3'>
                <SortSelect value={sort} onChange={onSortChange} options={SONG_SORT_OPTIONS} />
                <button
                    type='button'
                    onClick={onTogglePaginated}
                    aria-pressed={!isPaginated}
                    className={cn(
                        "flex h-11 cursor-pointer items-center gap-2 rounded-xl border px-4 text-sm font-medium shadow-sm transition-all",
                        !isPaginated
                            ? "border-primary bg-primary text-white dark:bg-primary-hover"
                            : "border-ink-200 bg-surface text-ink-700 hover:border-brand-200 dark:border-white/10 dark:text-white",
                    )}
                    title={isPaginated ? "Disable pagination to view all songs" : "Enable pagination"}
                >
                    <LayoutList className='h-4 w-4' />
                    <span>{isPaginated ? "Paginated" : "Show All"}</span>
                </button>
                <ViewToggle view={viewMode} onChange={onViewModeChange} />
            </div>
        </div>
    )
}
