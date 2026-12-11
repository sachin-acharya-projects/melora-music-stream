import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "react-toastify"

import { searchHistoryApi } from "@/features/search/api"
import type { SearchHistoryEntry } from "@/features/search/types"

export function useSearchHistory(limit = 10) {
    return useQuery({
        queryKey: ["search-history", limit],
        queryFn: () => searchHistoryApi.getRecent(limit),
    })
}

export function useDeleteSearchHistory() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (entryId: string) => searchHistoryApi.deleteEntry(entryId),
        onSuccess: () => {
            void queryClient.invalidateQueries({ queryKey: ["search-history"] })
        },
        onError: () => toast.error("Failed to delete search"),
    })
}

export function useClearSearchHistory() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: () => searchHistoryApi.clear(),
        onSuccess: () => {
            void queryClient.invalidateQueries({ queryKey: ["search-history"] })
        },
        onError: () => toast.error("Failed to clear history"),
    })
}

export type { SearchHistoryEntry }
