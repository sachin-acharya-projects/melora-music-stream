import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "react-toastify"

import { artistsKeys } from "@/features/artists"
import { historyService } from "@/features/history/api"
import { historyKeys, historyQueries } from "@/features/history/queries"
import { statsKeys } from "@/features/stats"
import type { Song } from "@/shared/types"

export function useHistory(options: { page?: number; page_size?: number } = {}) {
    return useQuery(historyQueries.list(options))
}

export function useRecentlyPlayed(options: { page?: number; page_size?: number } = {}) {
    return useQuery(historyQueries.recentlyPlayed(options))
}

export function useRecordListen() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: ({ song, playDuration }: { song: Song; playDuration?: number }) =>
            historyService.record(song, playDuration),
        onSuccess: () => {
            void queryClient.invalidateQueries({ queryKey: historyKeys.all })
            void queryClient.invalidateQueries({ queryKey: statsKeys.all })
            void queryClient.invalidateQueries({ queryKey: artistsKeys.detailAll })
        },
        onError: () => toast.error("Failed to record listen"),
    })
}

export function useUpdatePlayDuration() {
    return useMutation({
        mutationFn: ({ entryId, playDuration }: { entryId: string; playDuration: number }) =>
            historyService.updateDuration(entryId, playDuration),
        onError: () => toast.error("Failed to update listen"),
    })
}
