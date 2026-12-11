import { Sparkles } from "lucide-react"

import { SongBrowser } from "@/features/library"
import { usePlayerStore } from "@/features/player"
import { useRecommendations } from "@/features/radio"
import { useTitle } from "@/shared/hooks/use-title"
import type { ArtistSong } from "@/shared/types"
import { QueryState } from "@/shared/ui/query-state"

const RECOMMENDATIONS_PAGE_LIMIT = 50

export default function Recommendations() {
    useTitle("Made for you")
    const recommendationsQuery = useRecommendations(RECOMMENDATIONS_PAGE_LIMIT)
    const songs = recommendationsQuery.data ?? []
    const setPlaylist = usePlayerStore((s) => s.setPlaylist)

    const handlePlay = (list: ArtistSong[], index: number) => {
        setPlaylist(
            list.map((s) => ({ ...s, created_at: s.created_at ?? "" })),
            index,
            "recommendations",
        )
    }

    return (
        <div className='pb-page-end mx-auto w-full max-w-375 px-4 pt-4'>
            <div className='mb-6'>
                <h1 className='flex items-center gap-2 text-2xl font-bold dark:text-white'>
                    <Sparkles className='text-primary size-5' />
                    Made for <span className='text-primary'>you</span>
                </h1>
                <p className='text-fg-muted mt-1 text-sm'>Suggested from your listening history</p>
            </div>

            <QueryState
                query={{
                    isLoading: false,
                    isError: recommendationsQuery.isError,
                    refetch: recommendationsQuery.refetch,
                }}
            >
                <SongBrowser
                    songs={songs}
                    isLoading={recommendationsQuery.isLoading}
                    onPlay={handlePlay}
                />
            </QueryState>
        </div>
    )
}
