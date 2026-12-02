import { PlaylistCollectionTabs } from "@/features/playlists/components/playlist-collection-tabs"
import type { PlaylistSortOptions } from "@/features/playlists/api"
import { OUTLINE_BUTTON } from "@/features/playlists/lib/styles"
import {
    TAB_LABELS,
    type PlaylistMembership,
    type PlaylistsTab,
} from "@/features/playlists/lib/tabs"
import { cn } from "@/shared/lib/cn"
import { SortSelect, type SortSelectOption } from "@/shared/ui/sort-select"
import { Search } from "lucide-react"

const COLLECTION_SORT_OPTIONS: SortSelectOption[] = [
    { value: "created_at:desc", label: "Recently added" },
    { value: "created_at:asc", label: "Oldest first" },
    { value: "name:asc", label: "Name A–Z" },
    { value: "name:desc", label: "Name Z–A" },
]

const MEMBERSHIP_OPTIONS: SortSelectOption[] = [
    { value: "all", label: "All Playlists" },
    { value: "owned", label: "Owned by Me" },
    { value: "collaborating", label: "I am a Collaborator" },
]

const SEARCH_PLACEHOLDER: Record<PlaylistsTab, string> = {
    mine: "Search your playlists...",
    discover: "Search public playlists...",
    following: "Search followed playlists...",
}

interface PlaylistCollectionHeaderProps {
    view: PlaylistsTab
    onTabChange?: (tab: PlaylistsTab) => void
    membership: PlaylistMembership
    onMembershipChange?: (value: PlaylistMembership) => void
    search: string
    onSearchChange?: (query: string) => void
    sort: PlaylistSortOptions
    onSortChange: (sort: PlaylistSortOptions) => void
    onOpenSearchAdd: () => void
}

export function PlaylistCollectionHeader(props: PlaylistCollectionHeaderProps) {
    const { view, onTabChange, onMembershipChange, onSearchChange } = props
    const isOwnerView = view === "mine"

    return (
        <div className='mb-6 flex flex-nowrap items-end justify-between gap-4'>
            <div className='flex items-center gap-3'>
                <span aria-hidden='true' className='bg-primary h-9 w-1 shrink-0 rounded-full' />
                <div>
                    <h1 className='text-3xl font-bold tracking-tight dark:text-white'>
                        {TAB_LABELS[view].title.split(" ")[0]}{" "}
                        <span className='text-primary'>Playlists</span>
                    </h1>
                    <p className='text-fg-muted mt-1 text-sm'>{TAB_LABELS[view].subtitle}</p>
                </div>
            </div>
            <div className='flex shrink-0 flex-nowrap items-center justify-end gap-2'>
                {isOwnerView && onMembershipChange && (
                    <SortSelect
                        value={props.membership}
                        onChange={(v) => onMembershipChange(v as PlaylistMembership)}
                        options={MEMBERSHIP_OPTIONS}
                    />
                )}
                {onSearchChange && (
                    <div className='relative w-56 shrink-0'>
                        <Search className='text-ink-400 absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2' />
                        <input
                            type='search'
                            aria-label='Search playlists'
                            value={props.search}
                            onChange={(e) => onSearchChange(e.target.value)}
                            placeholder={SEARCH_PLACEHOLDER[view]}
                            className='bg-surface focus:border-primary h-11 w-full rounded-xl border pr-4 pl-10 text-sm shadow-sm transition-all focus:outline-none dark:border-white/10 dark:text-white'
                        />
                    </div>
                )}
                {onTabChange && <PlaylistCollectionTabs view={view} onTabChange={onTabChange} />}
                <div
                    aria-hidden={!isOwnerView}
                    className={cn(
                        "flex items-center gap-3 overflow-hidden whitespace-nowrap transition-all duration-300 ease-in-out",
                        isOwnerView
                            ? "max-w-[400px] opacity-100"
                            : "pointer-events-none invisible -ml-3 max-w-0 opacity-0",
                    )}
                >
                    <SortSelect
                        value={`${props.sort.sort_by ?? "created_at"}:${props.sort.order ?? "desc"}`}
                        onChange={(value) => {
                            const [sort_by, order] = value.split(":") as [
                                "name" | "created_at",
                                "asc" | "desc",
                            ]
                            props.onSortChange({ sort_by, order })
                        }}
                        options={COLLECTION_SORT_OPTIONS}
                    />
                    <button
                        type='button'
                        onClick={props.onOpenSearchAdd}
                        className={cn(OUTLINE_BUTTON, "h-11")}
                    >
                        <Search className='text-primary h-4 w-4' /> Search & Add
                    </button>
                </div>
            </div>
        </div>
    )
}
