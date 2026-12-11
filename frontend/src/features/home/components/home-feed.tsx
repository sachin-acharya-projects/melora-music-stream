import { Music2 } from "lucide-react"

import { HomeNotice } from "@/features/home/components/home-notice"
import { HomeSectionHeading } from "@/features/home/components/home-section-heading"
import { HomeSongSection } from "@/features/home/components/home-song-section"
import { useHomeFeed } from "@/features/home/hooks/use-home-feed"
import type { Song } from "@/shared/types"

type PlaySongs = (songs: Song[], index: number, context?: string) => void

export function HomeFeed({ playSongs }: { playSongs: PlaySongs }) {
    const feed = useHomeFeed()
    const play = (context: string) => (songs: Song[], index: number) =>
        playSongs(songs, index, context)

    return (
        <div className='space-y-10'>
            <section className='space-y-6'>
                <HomeSectionHeading
                    title='Your listening'
                    subtitle='Your music, shaped by what you play'
                />
                <HomeSongSection
                    title='Recently played'
                    subtitle='Jump back into your latest listens'
                    songs={feed.recent.songs}
                    query={feed.recent.query}
                    onPlay={play("recent")}
                    viewAllHref='/recently-played'
                />
                <HomeSongSection
                    title='Made for you'
                    subtitle='Suggested from your listening history'
                    songs={feed.recommended.songs}
                    query={feed.recommended.query}
                    onPlay={play("recommendations")}
                    viewAllHref='/recommendations'
                />
                <HomeSongSection
                    title='Top songs'
                    subtitle='Your most played'
                    songs={feed.top.songs}
                    query={feed.top.query}
                    onPlay={play("top-songs")}
                />
            </section>
            <section className='space-y-6'>
                <HomeSectionHeading title='Explore' subtitle='Find something new to listen to' />
                <HomeSongSection
                    title='Trending now'
                    subtitle='What the world is listening to'
                    songs={feed.trending.songs}
                    query={feed.trending.query}
                    onPlay={play("discover")}
                />
                <HomeSongSection
                    title='New releases'
                    subtitle='Fresh albums worth a listen'
                    songs={feed.newReleases.songs}
                    query={feed.newReleases.query}
                    onPlay={play("discover")}
                    viewAllHref='/new-releases'
                    hideOnError
                />
                <HomeSongSection
                    title='Moods'
                    subtitle='Curated for how you feel'
                    songs={feed.moods.songs}
                    query={feed.moods.query}
                    onPlay={play("discover")}
                    hideOnError
                />
            </section>
            {feed.personalEmpty && (
                <HomeNotice icon={Music2} title='Discover new music'>
                    Search for songs, artists, or albums to start listening
                </HomeNotice>
            )}
        </div>
    )
}
