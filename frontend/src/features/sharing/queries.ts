import { queryOptions } from "@tanstack/react-query"

import { playlistService } from "@/features/playlists"

/** Query keys owned by the sharing feature. */
export const sharingKeys = {
    sharedPlaylist: (token: string) => ["shared-playlist", token] as const,
}

export const sharingQueries = {
    sharedPlaylist: (token: string) =>
        queryOptions({
            queryKey: sharingKeys.sharedPlaylist(token),
            queryFn: () => playlistService.getSharedPlaylist(token),
        }),
}
