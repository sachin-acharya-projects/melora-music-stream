import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "react-toastify"

import { historyService } from "@/features/history/api"
import type { Song } from "@/shared/types"

export function useHistory(options: { page?: number; page_size?: number } = {}) {
    return useQuery({
        queryKey: ["history", options],
        queryFn: () => historyService.getAll(options),
    })
}

export function useRecentlyPlayed(options: { page?: number; page_size?: number } = {}) {
    return useQuery({
        queryKey: ["history", "recently-played", options],
        queryFn: () => historyService.getRecentlyPlayed(options),
    })
}

export function useRecordListen() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: ({ song, playDuration }: { song: Song; playDuration?: number }) =>
            historyService.record(song, playDuration),
        onSuccess: () => {
            void queryClient.invalidateQueries({ queryKey: ["history"] })
            void queryClient.invalidateQueries({ queryKey: ["stats"] })
            void queryClient.invalidateQueries({ queryKey: ["artist"] })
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
