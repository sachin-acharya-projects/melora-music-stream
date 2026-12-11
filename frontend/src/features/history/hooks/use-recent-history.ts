import { useQuery } from "@tanstack/react-query"

import { historyQueries } from "@/features/history/queries"
import type { HistoryItem } from "@/features/history/types"

export function useRecentHistory(limit: number) {
    return useQuery({
        ...historyQueries.recent(limit),
        placeholderData: (previous: HistoryItem[] | undefined) => previous,
    })
}
