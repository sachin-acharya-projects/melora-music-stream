import { useMutation, useQuery } from "@tanstack/react-query"

import { type RadioSeedType, recommendationsService } from "@/features/radio/api"
import { radioQueries } from "@/features/radio/queries"
import { API_LIMITS } from "@/shared/lib/constants"

export function useRecommendations(limit: number = API_LIMITS.RECOMMENDATIONS) {
    return useQuery(radioQueries.recommendations(limit))
}

export function useRadioMoods() {
    return useQuery(radioQueries.moods())
}

export function useRadioGenres() {
    return useQuery(radioQueries.genres())
}

export function useRadioSeeds() {
    return useQuery(radioQueries.seeds())
}

export function useGenerateRadio() {
    return useMutation({
        mutationFn: ({
            seedType,
            seedValue,
            count,
        }: {
            seedType: RadioSeedType
            seedValue: string
            count?: number
        }) => recommendationsService.generateRadio(seedType, seedValue, count),
    })
}
