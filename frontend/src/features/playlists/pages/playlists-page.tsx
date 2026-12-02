import { PlaylistCollection } from "@/features/playlists/components/playlist-collection"
import { PlaylistDetail } from "@/features/playlists/components/playlist-detail"
import { usePlaylistsPage } from "@/features/playlists/hooks/use-playlists-page"
import { Spinner } from "@/shared/ui/spinner"

export default function PlaylistsPage() {
    const page = usePlaylistsPage()

    if (page.activePlaylistId && page.activePlaylist) {
        return <PlaylistDetail key={page.activePlaylistId} playlistId={page.activePlaylistId} />
    }

    if (page.activePlaylistId && page.active.isLoading) {
        return (
            <div className='flex justify-center pt-20'>
                <Spinner size='xl' className='text-primary-hover' />
            </div>
        )
    }

    return (
        <PlaylistCollection
            view={page.tab}
            onTabChange={page.setTab}
            playlists={page.visible}
            isLoading={page.active.isLoading}
            isError={page.active.isError}
            onRetry={page.active.refetch}
            sort={page.sort}
            onSortChange={page.changeSort}
            membership={page.membership}
            onMembershipChange={page.setMembership}
            search={page.query}
            onSearchChange={page.setQuery}
            onFollow={page.follow.mutateAsync}
            isFollowing={page.follow.isPending}
        />
    )
}
