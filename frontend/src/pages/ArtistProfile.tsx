import { ArtistMoreInfoModal } from "@/components/artist-more-info/artist-more-info-modal"
import { RecentlyPlayedCard } from "@/components/recently-played-card/recently-played-card"
import { SongBrowser } from "@/components/song-browser/song-browser"
import {
    useArtist,
    useArtistAlbums,
    useArtistRecentlyPlayed,
    useArtistSongs,
    useFollowArtist,
} from "@/hooks/useArtists"
import { usePlayerStore } from "@/hooks/usePlayer"
import { useDragScroll } from "@/hooks/useDragScroll"
import { useTitle } from "@/hooks/useTitle"
import { cn, formatDuration, slugify } from "@/lib/utils"
import { type ArtistAlbum, type ArtistSong } from "@/types"
import { AnimatePresence, motion } from "framer-motion"
import {
    ChevronLeft,
    ChevronRight,
    Clock,
    Disc3,
    Heart,
    Info,
    Loader2,
    Mic2,
    Play,
    Shuffle,
    Youtube,
} from "lucide-react"
import { useState } from "react"
import { Link, useNavigate, useParams } from "react-router-dom"

type ArtistTab = "songs" | "albums"

const albumKey = (album: ArtistAlbum) =>
    album.id ? encodeURIComponent(album.id) : slugify(album.name)

const toSongs = (songs: ArtistSong[]) =>
    songs.map((s) => ({ ...s, created_at: s.created_at ?? "" }))

export default function ArtistProfile() {
    const navigate = useNavigate()
    const { slug } = useParams<{ slug: string }>()
    const [tab, setTab] = useState<ArtistTab>("songs")
    const [showMoreInfo, setShowMoreInfo] = useState(false)

    const { data: artist, isLoading } = useArtist(slug ?? null)
    const songsQuery = useArtistSongs(slug ?? null)
    const albumsQuery = useArtistAlbums(tab === "albums" ? (slug ?? null) : null)
    const recentlyPlayedQuery = useArtistRecentlyPlayed(slug ?? null)
    const followArtist = useFollowArtist()
    const setPlaylist = usePlayerStore((s) => s.setPlaylist)
    const { ref: recentlyPlayedScrollRef, isDragging, handlers } = useDragScroll<HTMLDivElement>()

    const scrollRecentlyPlayed = (dir: 1 | -1) => {
        recentlyPlayedScrollRef.current?.scrollBy({ left: dir * 300, behavior: "smooth" })
    }

    useTitle(artist ? artist.name : "Artist")

    if (isLoading && !artist) {
        return (
            <div className='flex justify-center pt-20'>
                <Loader2 className='text-primary h-12 w-12 animate-spin' aria-hidden />
            </div>
        )
    }

    if (!artist) {
        return (
            <div className='max-w-content mx-auto w-full px-4 pt-4 pb-40'>
                <button
                    onClick={() => navigate("/artists")}
                    className='text-muted-foreground hover:text-primary mb-6 flex cursor-pointer items-center gap-1 text-sm transition-colors'
                >
                    <ChevronLeft className='h-4 w-4' /> Artists
                </button>
                <div className='flex flex-col items-center gap-6 py-16 text-center'>
                    <span className='bg-primary-soft flex h-20 w-20 items-center justify-center rounded-full'>
                        <Mic2 className='text-primary h-9 w-9' aria-hidden />
                    </span>
                    <div className='flex flex-col gap-1'>
                        <h2 className='text-foreground text-lg font-semibold'>Artist not found</h2>
                        <p className='text-muted-foreground text-sm'>
                            This artist may have been removed.
                        </p>
                    </div>
                </div>
            </div>
        )
    }

    const songs = songsQuery.data ?? []
    const playableSongs = toSongs(songs)
    const totalDuration = playableSongs.reduce((acc, s) => acc + (s.duration || 0), 0)
    const recentlyPlayed = recentlyPlayedQuery.data ?? []

    const handlePlay = (list: ArtistSong[], index: number) => {
        setPlaylist(toSongs(list), index, `artist:${artist.id}`)
    }

    const handleShuffle = () => {
        setPlaylist(playableSongs, 0, `artist:${artist.id}`)
    }

    const handleFollow = async () => {
        await followArtist.mutateAsync(artist.id)
    }

    const renderAlbums = () => {
        const albums = albumsQuery.data?.albums ?? []
        if (albumsQuery.isLoading) {
            return (
                <div className='flex justify-center pt-12'>
                    <Loader2 className='text-primary h-10 w-10 animate-spin' aria-hidden />
                </div>
            )
        }
        if (albums.length === 0) {
            return (
                <div className='flex flex-col items-center gap-4 py-16 text-center'>
                    <span className='bg-primary-soft flex h-20 w-20 items-center justify-center rounded-full'>
                        <Disc3 className='text-primary h-9 w-9' aria-hidden />
                    </span>
                    <h2 className='text-foreground text-lg font-semibold'>No albums</h2>
                    <p className='text-muted-foreground text-sm'>
                        No albums available for this artist.
                    </p>
                </div>
            )
        }
        return (
            <div className='grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5'>
                {albums.map((album) => {
                    const cover = album.cover_image_url ?? album.songs[0]?.thumbnail ?? ""
                    return (
                        <div
                            key={album.id ?? album.name}
                            onClick={() => navigate(`/artists/${slug}/album/${albumKey(album)}`)}
                            className='bg-card border-border hover:border-primary/40 group cursor-pointer rounded-lg border p-3 transition-[transform,box-shadow,border-color] duration-[150ms] ease-out hover:-translate-y-1 hover:shadow-lg'
                        >
                            <div className='relative aspect-square w-full overflow-hidden rounded-lg'>
                                {cover ? (
                                    <img
                                        src={cover}
                                        alt={album.name}
                                        loading='lazy'
                                        decoding='async'
                                        referrerPolicy='no-referrer'
                                        className='h-full w-full object-cover'
                                    />
                                ) : (
                                    <div className='bg-primary-soft flex h-full w-full items-center justify-center'>
                                        <Disc3 className='text-primary h-10 w-10' aria-hidden />
                                    </div>
                                )}
                            </div>
                            <h3 className='text-foreground mt-3 truncate text-sm font-semibold'>
                                {album.name}
                            </h3>
                            <p className='text-muted-foreground mt-0.5 text-xs'>
                                {album.songs.length} {album.songs.length === 1 ? "song" : "songs"}
                            </p>
                        </div>
                    )
                })}
            </div>
        )
    }

    return (
        <div className='max-w-content mx-auto w-full px-4 pt-4 pb-40'>
            <button
                onClick={() => navigate("/artists")}
                className='text-muted-foreground hover:text-primary mb-6 flex cursor-pointer items-center gap-1 text-sm transition-colors'
            >
                <ChevronLeft className='h-4 w-4' /> Artists
            </button>

            <div className='mb-8 flex flex-col items-center gap-6 sm:flex-row sm:items-end'>
                <div className='shrink-0'>
                    {artist.thumbnail_url ? (
                        <img
                            src={artist.thumbnail_url}
                            alt={artist.name}
                            referrerPolicy='no-referrer'
                            className='h-44 w-44 rounded-full object-cover shadow-lg sm:h-56 sm:w-56'
                        />
                    ) : (
                        <div className='bg-primary-soft text-primary flex h-44 w-44 items-center justify-center rounded-full shadow-lg sm:h-56 sm:w-56'>
                            <span className='text-6xl font-bold'>
                                {artist.name.charAt(0).toUpperCase()}
                            </span>
                        </div>
                    )}
                </div>

                <div className='min-w-0 flex-1 text-center sm:text-left'>
                    <div className='flex flex-wrap items-center justify-center gap-2 sm:justify-start'>
                        <h1 className='text-foreground m-0 text-3xl leading-none font-bold capitalize'>
                            {artist.name}
                        </h1>
                        {artist.is_from_youtube && (
                            <span className='bg-primary-soft text-primary inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium'>
                                <Youtube className='h-3.5 w-3.5' /> YouTube
                            </span>
                        )}
                    </div>
                    <p className='text-muted-foreground mt-1 text-sm'>
                        {artist.follower_count.toLocaleString()}{" "}
                        {artist.follower_count === 1 ? "follower" : "followers"}
                        {artist.monthly_listeners != null &&
                            ` · ${artist.monthly_listeners.toLocaleString()} monthly listeners`}
                    </p>

                    {artist.genres.length > 0 && (
                        <div className='mt-2 flex flex-wrap items-center justify-center gap-1.5 sm:justify-start'>
                            {artist.genres.map((genre) => (
                                <span
                                    key={genre}
                                    className='bg-secondary text-foreground rounded-full px-2.5 py-0.5 text-xs font-medium'
                                >
                                    {genre}
                                </span>
                            ))}
                        </div>
                    )}

                    {artist.bio && (
                        <p className='text-muted-foreground mt-3 max-w-xl text-sm'>{artist.bio}</p>
                    )}

                    <div className='mt-4 flex flex-wrap items-center justify-center gap-2 sm:justify-start'>
                        <button
                            onClick={() => handlePlay(playableSongs, 0)}
                            disabled={playableSongs.length === 0}
                            className='bg-primary text-primary-foreground hover:bg-primary-hover flex h-10 cursor-pointer items-center gap-2 rounded-md px-4 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50'
                        >
                            <Play className='h-4 w-4 translate-x-0.5 fill-current' /> Play
                        </button>
                        <button
                            onClick={handleShuffle}
                            disabled={playableSongs.length === 0}
                            className='border-border bg-card text-foreground hover:bg-secondary flex h-10 cursor-pointer items-center gap-2 rounded-md border px-4 text-sm font-medium transition-all disabled:cursor-not-allowed disabled:opacity-50'
                        >
                            <Shuffle className='h-4 w-4' /> Shuffle
                        </button>
                        <button
                            onClick={handleFollow}
                            disabled={followArtist.isPending}
                            className={cn(
                                "flex h-10 cursor-pointer items-center gap-2 rounded-md border px-4 text-sm font-medium transition-all disabled:cursor-not-allowed disabled:opacity-50",
                                artist.is_following
                                    ? "border-primary/40 bg-primary-soft text-primary"
                                    : "border-border bg-card hover:bg-secondary text-foreground",
                            )}
                        >
                            {followArtist.isPending ? (
                                <Loader2 className='h-4 w-4 animate-spin' />
                            ) : (
                                <Heart
                                    className={cn(
                                        "h-4 w-4",
                                        artist.is_following && "text-primary fill-current",
                                    )}
                                />
                            )}
                            {artist.is_following ? "Following" : "Follow"}
                        </button>
                        {artist.more_info && (
                            <button
                                onClick={() => setShowMoreInfo(true)}
                                className='border-border bg-card text-foreground hover:bg-secondary flex h-10 cursor-pointer items-center gap-2 rounded-md border px-4 text-sm font-medium transition-all'
                            >
                                <Info className='h-4 w-4' /> More Info
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {recentlyPlayed.length > 0 && (
                <section className='mb-10'>
                    <div className='mb-4 flex items-center justify-between'>
                        <div className='flex items-center gap-2'>
                            <Clock className='text-primary h-4 w-4' aria-hidden />
                            <h2 className='text-foreground text-lg font-bold'>
                                Recently played by you
                            </h2>
                        </div>
                        <div className='flex items-center gap-4'>
                            <Link
                                to={`/artists/${slug}/recently-played`}
                                className='text-primary hover:text-primary-hover flex h-8 cursor-pointer items-center text-sm leading-none font-medium transition-colors'
                            >
                                View All
                            </Link>
                            <div className='flex items-center gap-2'>
                                <button
                                    onClick={() => scrollRecentlyPlayed(-1)}
                                    className='border-border bg-card text-foreground hover:bg-secondary flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border shadow-sm transition-colors'
                                    aria-label='Scroll left'
                                >
                                    <ChevronLeft className='h-4 w-4' />
                                </button>
                                <button
                                    onClick={() => scrollRecentlyPlayed(1)}
                                    className='border-border bg-card text-foreground hover:bg-secondary flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border shadow-sm transition-colors'
                                    aria-label='Scroll right'
                                >
                                    <ChevronRight className='h-4 w-4' />
                                </button>
                            </div>
                        </div>
                    </div>
                    <div
                        ref={recentlyPlayedScrollRef}
                        {...handlers}
                        className={`flex gap-5 overflow-x-auto px-1 py-2 ${
                            isDragging ? "cursor-grabbing select-none" : "cursor-grab"
                        }`}
                        style={{ scrollbarWidth: "none" }}
                    >
                        {recentlyPlayed.map((song, index) => (
                            <RecentlyPlayedCard
                                key={song.id}
                                song={song}
                                onClick={() => handlePlay(recentlyPlayed, index)}
                            />
                        ))}
                    </div>
                </section>
            )}

            <div className='border-border bg-background/90 sticky top-22 z-40 -mx-4 mb-4 border-y px-4 py-3 backdrop-blur-sm'>
                <div className='border-border bg-card inline-flex items-center gap-1 rounded-lg border p-1'>
                    {(["songs", "albums"] as ArtistTab[]).map((t) => (
                        <button
                            key={t}
                            onClick={() => setTab(t)}
                            className={`cursor-pointer rounded-md px-4 py-2 text-sm font-medium transition-all ${
                                tab === t
                                    ? "bg-primary text-primary-foreground"
                                    : "text-muted-foreground hover:text-foreground"
                            }`}
                        >
                            {t === "songs" ? `Songs (${songs.length})` : "Albums"}
                        </button>
                    ))}
                </div>
                <p className='text-muted-foreground mt-2 text-xs'>
                    {songs.length} {songs.length === 1 ? "song" : "songs"} ·{" "}
                    {formatDuration(totalDuration)}
                </p>
            </div>

            <AnimatePresence mode='wait'>
                <motion.div
                    key={tab}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.2 }}
                >
                    {tab === "songs" ? (
                        <SongBrowser
                            songs={songs}
                            isLoading={songsQuery.isLoading && !songsQuery.data}
                            onPlay={handlePlay}
                        />
                    ) : (
                        renderAlbums()
                    )}
                </motion.div>
            </AnimatePresence>

            {showMoreInfo && artist.more_info && (
                <ArtistMoreInfoModal
                    artistName={artist.name}
                    info={artist.more_info}
                    onClose={() => setShowMoreInfo(false)}
                />
            )}
        </div>
    )
}
