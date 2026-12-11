import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "react-toastify"

import { statsService } from "@/features/stats/api"
import { statsQueries } from "@/features/stats/queries"

export function useStats() {
    return useQuery(statsQueries.summary())
}

export function useTopSongs(limit = 10) {
    return useQuery({
        ...statsQueries.topSongs(limit),
        placeholderData: (previous) => previous,
    })
}

export function useRecalculateStats() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: statsService.recalculate,
        onSuccess: (data) => {
            queryClient.setQueryData(statsQueries.summary().queryKey, data)
            toast.success("Stats refreshed")
        },
        onError: () => toast.error("Failed to refresh stats"),
    })
}
