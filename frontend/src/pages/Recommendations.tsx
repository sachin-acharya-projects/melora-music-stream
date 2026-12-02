import { SongBrowser } from "@/components/song-browser/song-browser"
import { usePlayerStore } from "@/hooks/usePlayer"
import { useRecommendations } from "@/hooks/useRecommendations"
import { useTitle } from "@/hooks/useTitle"
import { type ArtistSong } from "@/types"
import { Sparkles } from "lucide-react"

const RECOMMENDATIONS_PAGE_LIMIT = 50

export default function Recommendations() {
    useTitle("Made for you")
    const { data, isLoading } = useRecommendations(RECOMMENDATIONS_PAGE_LIMIT)
    const songs = data ?? []
    const setPlaylist = usePlayerStore((s) => s.setPlaylist)

    const handlePlay = (list: ArtistSong[], index: number) => {
        setPlaylist(
            list.map((s) => ({ ...s, created_at: s.created_at ?? "" })),
            index,
            "recommendations",
        )
    }

    return (
        <div className='max-w-content mx-auto w-full px-4 pt-4 pb-40'>
            <div className='mb-6'>
                <h1 className='text-foreground flex items-center gap-2 text-2xl font-bold'>
                    <Sparkles className='text-primary h-5 w-5' aria-hidden />
                    Made for <span className='text-primary'>you</span>
                </h1>
                <p className='text-muted-foreground mt-1 text-sm'>
                    Suggested from your listening history
                </p>
            </div>

            <SongBrowser songs={songs} isLoading={isLoading} onPlay={handlePlay} />
        </div>
    )
}
