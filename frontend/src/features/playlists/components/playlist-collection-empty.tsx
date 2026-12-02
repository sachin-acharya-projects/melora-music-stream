import type { PlaylistsTab } from "@/features/playlists/lib/tabs"
import { Button } from "@/shared/ui/button"
import { EmptyState } from "@/shared/ui/empty-state"
import { ListMusic, Plus } from "lucide-react"

interface PlaylistCollectionEmptyProps {
    view: PlaylistsTab
    search: string
    onCreate: () => void
}

const EMPTY: Record<PlaylistsTab, { title: string; description: string }> = {
    mine: {
        title: "No playlists yet",
        description: "Create your first playlist to start organizing your music",
    },
    following: {
        title: "Not following anyone yet",
        description: "Follow playlists from Discover to see them here",
    },
    discover: {
        title: "No public playlists yet",
        description: "When the community publishes playlists, they'll show up here",
    },
}

export function PlaylistCollectionEmpty({ view, search, onCreate }: PlaylistCollectionEmptyProps) {
    const query = search.trim()
    if (query) {
        return (
            <EmptyState
                icon={ListMusic}
                className='py-16'
                title='No playlists found'
                description={`No results for “${query}”. Try a different search.`}
            />
        )
    }
    return (
        <EmptyState
            icon={ListMusic}
            className='py-16'
            title={EMPTY[view].title}
            description={EMPTY[view].description}
            action={
                view === "mine" ? (
                    <Button onClick={onCreate} size='lg' className='h-11 px-5 font-medium'>
                        <Plus className='h-4 w-4' /> Create Playlist
                    </Button>
                ) : null
            }
        />
    )
}
