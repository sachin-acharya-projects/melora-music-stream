import { queryOptions } from "@tanstack/react-query"

import { recommendationsService } from "@/features/radio/api"

/** Query keys owned by the radio feature (`["recommendations"]` and `["radio"]` roots). */
export const radioKeys = {
    recommendations: (limit: number) => ["recommendations", limit] as const,
    all: ["radio"] as const,
    moods: () => [...radioKeys.all, "moods"] as const,
    genres: () => [...radioKeys.all, "genres"] as const,
    seeds: () => [...radioKeys.all, "seeds"] as const,
}

export const radioQueries = {
    recommendations: (limit: number) =>
        queryOptions({
            queryKey: radioKeys.recommendations(limit),
            queryFn: () => recommendationsService.getRecommendations(limit),
            staleTime: 30 * 60 * 1000,
        }),
    moods: () =>
        queryOptions({
            queryKey: radioKeys.moods(),
            queryFn: () => recommendationsService.getRadioMoods(),
            staleTime: Infinity,
        }),
    genres: () =>
        queryOptions({
            queryKey: radioKeys.genres(),
            queryFn: () => recommendationsService.getRadioGenres(),
            staleTime: Infinity,
        }),
    seeds: () =>
        queryOptions({
            queryKey: radioKeys.seeds(),
            queryFn: () => recommendationsService.getRadioSeeds(),
            staleTime: 30 * 60 * 1000,
        }),
}
