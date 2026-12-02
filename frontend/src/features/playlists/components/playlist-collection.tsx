import { CreatePlaylistDialog } from "@/features/playlists/components/create-playlist-dialog"
import { PlaylistCard } from "@/features/playlists/components/playlist-card"
import { PlaylistCollectionEmpty } from "@/features/playlists/components/playlist-collection-empty"
import { PlaylistCollectionHeader } from "@/features/playlists/components/playlist-collection-header"
import { PlaylistMenuDialogs } from "@/features/playlists/components/playlist-menu-dialogs"
import { PlaylistSelectionBar } from "@/features/playlists/components/playlist-selection-bar"
import { SearchAddDialog } from "@/features/playlists/components/search-add-dialog"
import type { PlaylistSortOptions } from "@/features/playlists/api"
import { usePlaylistCollection } from "@/features/playlists/hooks/use-playlist-collection"
import type { PlaylistMembership, PlaylistsTab } from "@/features/playlists/lib/tabs"
import { FOCUS_RING } from "@/shared/lib/focus-ring"
import type { Playlist } from "@/shared/types"
import { ConfirmDialog } from "@/shared/ui/confirm-dialog"
import { Container } from "@/shared/ui/container"
import { QueryState } from "@/shared/ui/query-state"
import { Spinner } from "@/shared/ui/spinner"
import { Plus } from "lucide-react"

interface PlaylistCollectionProps {
    playlists: Playlist[]
    membership?: PlaylistMembership
    onMembershipChange?: (value: PlaylistMembership) => void
    isLoading?: boolean
    isError?: boolean
    onRetry?: () => void
    sort: PlaylistSortOptions
    onSortChange: (sort: PlaylistSortOptions) => void
    view?: PlaylistsTab
    onTabChange?: (tab: PlaylistsTab) => void
    search?: string
    onSearchChange?: (query: string) => void
    onFollow?: (playlistId: string) => Promise<{ is_following: boolean; follower_count: number }>
    isFollowing?: boolean
}

export function PlaylistCollection({
    playlists,
    membership = "all",
    isLoading = false,
    isError = false,
    onRetry,
    view = "mine",
    search = "",
    ...props
}: PlaylistCollectionProps) {
    const collection = usePlaylistCollection(playlists, view)
    const selectedCount = collection.selectedIds.length

    return (
        <Container>
            <PlaylistCollectionHeader
                view={view}
                onTabChange={props.onTabChange}
                membership={membership}
                onMembershipChange={props.onMembershipChange}
                search={search}
                onSearchChange={props.onSearchChange}
                sort={props.sort}
                onSortChange={props.onSortChange}
                onOpenSearchAdd={() => collection.setIsSearchAddOpen(true)}
            />

            <QueryState
                query={{ isLoading, isError, refetch: onRetry }}
                loading={
                    <div className='flex min-h-64 items-center justify-center py-16'>
                        <Spinner size='lg' className='text-primary-hover' />
                    </div>
                }
                isEmpty={playlists.length === 0}
                empty={
                    <PlaylistCollectionEmpty
                        view={view}
                        search={search}
                        onCreate={() => collection.setCreateMode("create")}
                    />
                }
            >
                <div className='grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-7 2xl:grid-cols-8'>
                    {playlists.map((playlist) => (
                        <PlaylistCard
                            key={playlist.id}
                            playlist={playlist}
                            collection={collection}
                            onFollow={props.onFollow}
                            isFollowing={props.isFollowing}
                        />
                    ))}
                    {view === "mine" && (
                        <button
                            type='button'
                            onClick={() => collection.setCreateMode("create")}
                            className={`border-ink-300 text-ink-400 hover:border-primary hover:text-primary flex aspect-square cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed transition-colors dark:border-white/10 ${FOCUS_RING}`}
                        >
                            <Plus className='h-8 w-8' />
                            <span className='text-sm font-medium'>New Playlist</span>
                        </button>
                    )}
                </div>
            </QueryState>

            <PlaylistSelectionBar
                selectedCount={selectedCount}
                totalCount={playlists.length}
                onToggleAll={collection.toggleSelectAll}
                onPlay={() => void collection.playSelected()}
                onDelete={() => collection.setIsBulkDeleteOpen(true)}
                onClear={collection.clearSelection}
            />

            <ConfirmDialog
                isOpen={!!collection.playlistToDelete}
                title='Delete Playlist'
                message={`Are you sure you want to delete "${collection.playlistToDelete?.name}"? This action cannot be undone.`}
                confirmText='Delete'
                onConfirm={collection.confirmDelete}
                onCancel={collection.cancelDelete}
                type='danger'
            />
            <ConfirmDialog
                isOpen={collection.isBulkDeleteOpen}
                title='Delete Playlists'
                message={`Are you sure you want to delete ${selectedCount} playlist${selectedCount === 1 ? "" : "s"}? This action cannot be undone.`}
                confirmText='Delete'
                onConfirm={collection.confirmBulkDelete}
                onCancel={() => collection.setIsBulkDeleteOpen(false)}
                type='danger'
            />

            {collection.createMode && (
                <CreatePlaylistDialog
                    mode={collection.createMode}
                    playlists={playlists}
                    onModeChange={collection.setCreateMode}
                    onClose={() => collection.setCreateMode(null)}
                />
            )}
            <PlaylistMenuDialogs menu={collection.menu} playlists={playlists} />
            {collection.isSearchAddOpen && (
                <SearchAddDialog
                    playlists={playlists}
                    onClose={() => collection.setIsSearchAddOpen(false)}
                    onSwitchToImport={() => {
                        collection.setIsSearchAddOpen(false)
                        collection.setCreateMode("import")
                    }}
                />
            )}
        </Container>
    )
}
