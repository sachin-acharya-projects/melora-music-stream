import { type PlaylistItem } from "@/features/player/types"
import { getUUID } from "@/shared/lib/uuid"
import type { Song } from "@/shared/types"

export const createPlaylistItem = (song: Song): PlaylistItem => ({
    ...song,
    queueId: getUUID(),
})
