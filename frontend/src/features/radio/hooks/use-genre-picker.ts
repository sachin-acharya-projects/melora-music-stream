import { shuffled } from "@/features/radio/lib/shuffle"
import { useMemo, useState } from "react"

export const GENRE_PREVIEW_LIMIT = 12
const SURPRISE_MAX_GENRES = 3

/** Filterable, multi-select genre list with a collapsed preview. */
export function useGenrePicker(genreNames: string[]) {
    const [selected, setSelected] = useState<string[]>([])
    const [query, setQuery] = useState("")
    const [showAll, setShowAll] = useState(false)

    const filtered = useMemo(() => {
        const needle = query.trim().toLowerCase()
        if (!needle) return genreNames
        return genreNames.filter((name) => name.toLowerCase().includes(needle))
    }, [genreNames, query])

    const visible =
        query.trim() || showAll ? filtered : filtered.slice(0, GENRE_PREVIEW_LIMIT)

    return {
        selected,
        setSelected,
        query,
        setQuery,
        showAll,
        toggleShowAll: () => setShowAll((value) => !value),
        filtered,
        visible,
        canExpand: !query.trim() && genreNames.length > GENRE_PREVIEW_LIMIT,
        toggle: (name: string) =>
            setSelected((current) =>
                current.includes(name) ? current.filter((g) => g !== name) : [...current, name],
            ),
        /** Pick up to three random genres and return them (also selects them). */
        surprise: (): string[] => {
            const picks = shuffled(genreNames).slice(0, SURPRISE_MAX_GENRES)
            setSelected(picks)
            return picks
        },
    }
}

export type GenrePicker = ReturnType<typeof useGenrePicker>
