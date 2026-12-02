import { ArtistCard } from "@/features/artists/components/artist-card"
import { useImportYouTubeArtist, useSuggestedArtists } from "@/features/artists/hooks/use-artists"
import { useTitle } from "@/shared/hooks/use-title"
import type { Artist } from "@/shared/types"
import { LoadMoreButton } from "@/features/artists/components/artists-browser/load-more-button"
import { PageSpinner } from "@/features/artists/components/artists-browser/page-spinner"
import { BackToArtists } from "@/features/artists/components/back-to-artists"
import { EmptyState } from "@/shared/ui/empty-state"
import { QueryState } from "@/shared/ui/query-state"
import { Mic2 } from "lucide-react"
import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { toast } from "react-toastify"

export default function ArtistsSuggested() {
    const navigate = useNavigate()
    const [importingId, setImportingId] = useState<string | null>(null)
    const suggestedQuery = useSuggestedArtists()
    const { data, fetchNextPage, isFetchingNextPage, hasNextPage } = suggestedQuery
    const importYouTube = useImportYouTubeArtist()
    const artists = data?.pages.flatMap((page) => page.items) ?? []
    const total = data?.pages[0]?.total ?? artists.length

    useTitle("Suggested Artists")

    const handleImport = async (artist: Artist) => {
        setImportingId(artist.id)
        try {
            const result = await importYouTube.mutateAsync({
                channel_id: artist.id,
                name: artist.name,
                thumbnail: artist.thumbnail_url,
            })
            navigate(`/artists/${result.slug}`)
        } catch {
            toast.error("Failed to import artist")
        } finally {
            setImportingId(null)
        }
    }

    return (
        <div className='mx-auto w-full max-w-none px-4 pt-4 pb-page-end'>
            <BackToArtists />

            <div className='mb-6'>
                <h1 className='text-2xl font-bold dark:text-white'>
                    Suggested <span className='text-red-500'>artists</span>
                </h1>
                <p className='mt-1 text-sm text-gray-500 dark:text-gray-400'>
                    {total} {total === 1 ? "artist" : "artists"} picked from your listening
                    history. Click any artist to import their music.
                </p>
            </div>

            <QueryState
                query={suggestedQuery}
                loading={<PageSpinner />}
                isEmpty={artists.length === 0}
                empty={
                    <EmptyState
                        icon={Mic2}
                        className='py-16'
                        title='No suggestions yet'
                        description='Listen to more music and suggestions will show up here.'
                    />
                }
            >
                <>
                    <div className='grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7'>
                        {artists.map((artist) => (
                            <ArtistCard
                                key={artist.id}
                                artist={artist}
                                onImport={handleImport}
                                isImporting={importingId === artist.id}
                                compact
                            />
                        ))}
                    </div>
                    {hasNextPage && (
                        <LoadMoreButton
                            onClick={() => void fetchNextPage()}
                            isLoading={isFetchingNextPage}
                        />
                    )}
                </>
            </QueryState>
        </div>
    )
}
