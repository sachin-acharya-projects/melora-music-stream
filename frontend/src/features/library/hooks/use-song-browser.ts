import { useMemo, useState } from "react"
import { toast } from "react-toastify"

import {
    filterAndSortSongs,
    type SongSortField,
    type SortOrder,
} from "@/features/library/lib/filter-sort-songs"
import { usePlayerStore } from "@/features/player"
import { useDebounce } from "@/shared/hooks/use-debounce"
import { MESSAGES } from "@/shared/lib/messages"
import type { ArtistSong } from "@/shared/types"

export const SONG_BROWSER_PAGE_SIZE = 10

export const toPlayable = (songs: ArtistSong[]) =>
    songs.map((s) => ({ ...s, created_at: s.created_at ?? "" }))

/** State for SongBrowser: debounced search, sort, optional pagination. */
export function useSongBrowser(songs: ArtistSong[]) {
    const addToNowPlaying = usePlayerStore((s) => s.addToQueue)
    const [search, setSearchState] = useState("")
    const debouncedSearch = useDebounce(search, 250)
    const [sort, setSortState] = useState("title:asc")
    const [isPaginated, setIsPaginated] = useState(true)
    const [currentPage, setCurrentPage] = useState(1)

    const [sortBy, sortOrder] = sort.split(":") as [SongSortField, SortOrder]
    const filtered = useMemo(
        () => filterAndSortSongs(songs, debouncedSearch, sortBy, sortOrder),
        [songs, debouncedSearch, sortBy, sortOrder],
    )

    const totalPages = Math.max(1, Math.ceil(filtered.length / SONG_BROWSER_PAGE_SIZE))
    const page = Math.min(currentPage, totalPages)
    const visible = isPaginated
        ? filtered.slice((page - 1) * SONG_BROWSER_PAGE_SIZE, page * SONG_BROWSER_PAGE_SIZE)
        : filtered

    return {
        search,
        setSearch: (value: string) => {
            setSearchState(value)
            setCurrentPage(1)
        },
        sort,
        setSort: (value: string) => {
            setSortState(value)
            setCurrentPage(1)
        },
        isPaginated,
        togglePaginated: () => {
            setIsPaginated((value) => !value)
            setCurrentPage(1)
        },
        page,
        totalPages,
        setPage: setCurrentPage,
        filtered,
        visible,
        addToQueue: (song: ArtistSong) => {
            addToNowPlaying(toPlayable([song])[0])
            toast.success(MESSAGES.QUEUE_ADDED)
        },
    }
}
