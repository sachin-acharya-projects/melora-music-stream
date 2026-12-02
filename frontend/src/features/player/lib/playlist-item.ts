import { type PlaylistItem } from "@/features/player/types"
import type { Song } from "@/shared/types"
import { getUUID } from "@/shared/lib/uuid"

export const createPlaylistItem = (song: Song): PlaylistItem => ({
    ...song,
    queueId: getUUID(),
})
