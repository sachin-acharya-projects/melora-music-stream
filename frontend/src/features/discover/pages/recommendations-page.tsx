import { SongBrowser } from "@/features/library"
import { usePlayerStore } from "@/features/player"
import { useRecommendations } from "@/features/radio"
import { useTitle } from "@/shared/hooks/use-title"
import type { ArtistSong } from "@/shared/types"
import { QueryState } from "@/shared/ui/query-state"
import { Sparkles } from "lucide-react"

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
        <div className='mx-auto w-full max-w-375 px-4 pt-4 pb-page-end'>
            <div className='mb-6'>
                <h1 className='flex items-center gap-2 text-2xl font-bold dark:text-white'>
                    <Sparkles className='h-5 w-5 text-red-500' />
                    Made for <span className='text-red-500'>you</span>
                </h1>
                <p className='mt-1 text-sm text-gray-500 dark:text-gray-400'>
                    Suggested from your listening history
                </p>
            </div>

            <QueryState query={{ ...recommendationsQuery, isLoading: false }}>
                <SongBrowser
                    songs={songs}
                    isLoading={recommendationsQuery.isLoading}
                    onPlay={handlePlay}
                />
            </QueryState>
        </div>
    )
}
