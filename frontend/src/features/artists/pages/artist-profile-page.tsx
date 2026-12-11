import { AnimatePresence, motion } from "framer-motion"
import { Mic2 } from "lucide-react"
import { useParams } from "react-router-dom"

import { ArtistMoreInfoDialog } from "@/features/artists/components/artist-more-info-dialog"
import { ArtistAlbumsGrid } from "@/features/artists/components/artist-profile/artist-albums-grid"
import { ArtistHeader } from "@/features/artists/components/artist-profile/artist-header"
import { ArtistRecentlyPlayedRail } from "@/features/artists/components/artist-profile/artist-recently-played-rail"
import { ArtistTabBar } from "@/features/artists/components/artist-profile/artist-tab-bar"
import { BackToArtists } from "@/features/artists/components/back-to-artists"
import { useArtistProfile } from "@/features/artists/hooks/use-artist-profile"
import { SongBrowser } from "@/features/library"
import { useTitle } from "@/shared/hooks/use-title"
import { EmptyState } from "@/shared/ui/empty-state"
import { QueryState } from "@/shared/ui/query-state"
import { Spinner } from "@/shared/ui/spinner"

export default function ArtistProfilePage() {
    const { slug = "" } = useParams<{ slug: string }>()
    const profile = useArtistProfile(slug || null)
    const { artist, artistQuery, songs, songsQuery } = profile

    useTitle(artist ? artist.name : "Artist")

    return (
        <div className='pb-page-end mx-auto w-full max-w-375 px-4 pt-4'>
            <BackToArtists />
            <QueryState
                query={{ ...artistQuery, isLoading: artistQuery.isLoading && !artist }}
                loading={
                    <div className='flex justify-center pt-20'>
                        <Spinner size='xl' className='text-primary-hover' />
                    </div>
                }
                isEmpty={!artist}
                empty={
                    <EmptyState
                        icon={Mic2}
                        className='py-16'
                        title='Artist not found'
                        description='This artist may have been removed.'
                    />
                }
            >
                {artist && (
                    <>
                        <ArtistHeader
                            artist={artist}
                            canPlay={profile.playableSongs.length > 0}
                            isFollowPending={profile.followArtist.isPending}
                            onPlay={profile.playAll}
                            onShuffle={profile.shuffle}
                            onToggleFollow={() => void profile.toggleFollow()}
                            onShowMoreInfo={() => profile.setShowMoreInfo(true)}
                        />

                        {profile.recentlyPlayed.length > 0 && (
                            <ArtistRecentlyPlayedRail
                                slug={slug}
                                songs={profile.recentlyPlayed}
                                onPlay={profile.play}
                            />
                        )}

                        <ArtistTabBar
                            tab={profile.tab}
                            onTabChange={profile.setTab}
                            songCount={songs.length}
                            totalDuration={profile.totalDuration}
                        />

                        <AnimatePresence mode='wait'>
                            <motion.div
                                key={profile.tab}
                                role='tabpanel'
                                initial={{ opacity: 0, y: 8 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -8 }}
                                transition={{ duration: 0.2 }}
                            >
                                {profile.tab === "songs" ? (
                                    <QueryState query={{ ...songsQuery, isLoading: false }}>
                                        <SongBrowser
                                            songs={songs}
                                            isLoading={songsQuery.isLoading && !songsQuery.data}
                                            onPlay={profile.play}
                                        />
                                    </QueryState>
                                ) : (
                                    <ArtistAlbumsGrid slug={slug} query={profile.albumsQuery} />
                                )}
                            </motion.div>
                        </AnimatePresence>

                        {artist.more_info && (
                            <ArtistMoreInfoDialog
                                open={profile.showMoreInfo}
                                artistName={artist.name}
                                info={artist.more_info}
                                onClose={() => profile.setShowMoreInfo(false)}
                            />
                        )}
                    </>
                )}
            </QueryState>
        </div>
    )
}
