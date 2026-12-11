import type { Song } from "@/shared/types"
import { ErrorState } from "@/shared/ui/error-state"
import type { QueryLike } from "@/shared/ui/query-state"
import { SongSection } from "@/shared/ui/song-section"

interface HomeSongSectionProps {
    title: string
    subtitle: string
    songs: Song[]
    query: QueryLike
    onPlay: (songs: Song[], index: number) => void
    viewAllHref?: string
    /** Rails that share a query with an earlier rail stay silent on error. */
    hideOnError?: boolean
}

/** A Home rail with its own error state (with retry) when its query fails. */
export function HomeSongSection({ query, hideOnError, ...section }: HomeSongSectionProps) {
    if (query.isError) {
        if (hideOnError) return null
        return (
            <section aria-label={section.title}>
                <h3 className='text-lg font-bold dark:text-white'>{section.title}</h3>
                <ErrorState
                    title={`Couldn't load ${section.title.toLowerCase()}`}
                    className='py-8'
                    onRetry={query.refetch ? () => void query.refetch?.() : undefined}
                />
            </section>
        )
    }
    return (
        <SongSection
            {...section}
            isLoading={query.isLoading}
            onPlay={(songs, index) =>
                section.onPlay(
                    songs.map((s) => ({ ...s, created_at: s.created_at ?? "" })),
                    index,
                )
            }
        />
    )
}
