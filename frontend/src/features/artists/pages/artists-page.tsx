import { AnimatePresence, motion } from "framer-motion"

import { ArtistsPageHeader } from "@/features/artists/components/artists-browser/artists-page-header"
import { LibraryArtistsPanel } from "@/features/artists/components/artists-browser/library-artists-panel"
import { YouTubeArtistsPanel } from "@/features/artists/components/artists-browser/youtube-artists-panel"
import { useArtistsPage } from "@/features/artists/hooks/use-artists-page"
import { artistsPageTitle, CONTENT_MOTION } from "@/features/artists/lib/artists-page-config"
import { useTitle } from "@/shared/hooks/use-title"

export default function ArtistsPage() {
    const page = useArtistsPage()
    const { tab, hasActiveSort, sortBy, order } = page.url

    useTitle(artistsPageTitle(tab, hasActiveSort, sortBy, order))

    return (
        <div className='pb-page-end mx-auto w-full max-w-none px-4 pt-4'>
            <ArtistsPageHeader page={page} />
            <AnimatePresence mode='wait'>
                <motion.div key={tab} {...CONTENT_MOTION}>
                    {tab === "youtube" ? (
                        <YouTubeArtistsPanel page={page} />
                    ) : (
                        <LibraryArtistsPanel page={page} />
                    )}
                </motion.div>
            </AnimatePresence>
        </div>
    )
}
