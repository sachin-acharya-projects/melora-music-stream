import { useQuery } from "@tanstack/react-query"

import { historyService } from "@/features/history/api"
import type { HistoryItem } from "@/features/history/types"

export function useRecentHistory(limit: number) {
    return useQuery({
        queryKey: ["history", "recent", limit],
        queryFn: () => historyService.getRecent(limit),
        staleTime: 30 * 60 * 1000,
        placeholderData: (previous: HistoryItem[] | undefined) => previous,
    })
}
