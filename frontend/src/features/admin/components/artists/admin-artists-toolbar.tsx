import { AdminSearchInput } from "@/features/admin/components/common/admin-search-input"
import {
    AdminSegmentedTabs,
    type AdminTab,
} from "@/features/admin/components/common/admin-segmented-tabs"
import type { ArtistSourceFilter } from "@/features/admin/hooks/use-admin-artists-page"
import { PUBLISHED_TABS, type PublishedFilter } from "@/features/admin/lib/filters"
import { SortSelect } from "@/shared/ui/sort-select"

const SORT_OPTIONS = [
    { value: "created_at:desc", label: "Recently added" },
    { value: "name:asc", label: "Name A–Z" },
    { value: "name:desc", label: "Name Z–A" },
    { value: "follower_count:desc", label: "Most followed" },
    { value: "monthly_listeners:desc", label: "Most listeners" },
    { value: "plays:desc", label: "Most played" },
]

const SOURCE_TABS: AdminTab<ArtistSourceFilter>[] = [
    { value: "all", label: "All" },
    { value: "youtube", label: "YouTube" },
    { value: "platform", label: "Platform" },
]

interface AdminArtistsToolbarProps {
    query: string
    onQueryChange: (value: string) => void
    source: ArtistSourceFilter
    onSourceChange: (value: ArtistSourceFilter) => void
    published: PublishedFilter
    onPublishedChange: (value: PublishedFilter) => void
    sort: string
    onSortChange: (value: string) => void
}

export function AdminArtistsToolbar(props: AdminArtistsToolbarProps) {
    return (
        <div className='mb-4 flex flex-wrap items-center gap-3'>
            <AdminSearchInput
                value={props.query}
                onChange={props.onQueryChange}
                placeholder='Search artists...'
                className='w-64'
            />
            <AdminSegmentedTabs
                label='Source'
                tabs={SOURCE_TABS}
                value={props.source}
                onChange={props.onSourceChange}
            />
            <AdminSegmentedTabs
                label='Visibility'
                tabs={PUBLISHED_TABS}
                value={props.published}
                onChange={props.onPublishedChange}
            />
            <SortSelect value={props.sort} onChange={props.onSortChange} options={SORT_OPTIONS} />
        </div>
    )
}
