import { useState } from "react"
import { toast } from "react-toastify"

import { usePlayerStore } from "@/features/player"
import type { RadioResponse, RadioSeedType } from "@/features/radio/api"
import { useGenerateRadio } from "@/features/radio/hooks/use-recommendations"
import { shuffled } from "@/features/radio/lib/shuffle"
import { MESSAGES } from "@/shared/lib/messages"
import type { ArtistSong } from "@/shared/types"

export const toPlayable = (songs: ArtistSong[]) =>
    songs.map((s) => ({ ...s, created_at: s.created_at ?? "" }))

const stationId = (station: Pick<RadioResponse, "seed_type" | "seed_value">) =>
    `radio:${station.seed_type}:${station.seed_value}`

/** Generates radio stations and plays them; tracks which seed is generating. */
export function useRadioStation() {
    const setPlaylist = usePlayerStore((s) => s.setPlaylist)
    const generate = useGenerateRadio()
    const [station, setStation] = useState<RadioResponse | null>(null)
    const [generatingFor, setGeneratingFor] = useState<string | null>(null)

    const start = async (seedType: RadioSeedType, seedValue: string) => {
        setGeneratingFor(`${seedType}:${seedValue}`)
        try {
            const result = await generate.mutateAsync({ seedType, seedValue })
            setStation(result)
            const songs = toPlayable(result.songs)
            if (songs.length > 0) {
                setPlaylist(songs, 0, stationId({ seed_type: seedType, seed_value: seedValue }))
            }
        } catch {
            toast.error(MESSAGES.RADIO_GENERATE_FAILED)
        } finally {
            setGeneratingFor(null)
        }
    }

    return {
        station,
        isGenerating: (seedType: RadioSeedType, seedValue: string) =>
            generatingFor === `${seedType}:${seedValue}`,
        start,
        shuffleStation: () => {
            if (!station || station.songs.length === 0) return
            setPlaylist(shuffled(toPlayable(station.songs)), 0, stationId(station))
        },
        playFromStation: (songs: ArtistSong[], index: number) => {
            if (station) setPlaylist(toPlayable(songs), index, stationId(station))
        },
    }
}

export type RadioStationController = ReturnType<typeof useRadioStation>
