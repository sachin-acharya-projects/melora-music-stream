import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "react-toastify"

import { statsService } from "@/features/stats/api"
import type { TopSongStat } from "@/features/stats/types"

export function useStats() {
    return useQuery({
        queryKey: ["stats"],
        queryFn: () => statsService.get(),
        staleTime: 30 * 60 * 1000,
    })
}

export function useTopSongs(limit = 10) {
    return useQuery({
        queryKey: ["stats", "top-songs", limit],
        queryFn: () => statsService.getTopSongs(limit),
        staleTime: 30 * 60 * 1000,
        placeholderData: (previous: TopSongStat[] | undefined) => previous,
    })
}

export function useRecalculateStats() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: statsService.recalculate,
        onSuccess: (data) => {
            queryClient.setQueryData(["stats"], data)
            toast.success("Stats refreshed")
        },
        onError: () => toast.error("Failed to refresh stats"),
    })
}
