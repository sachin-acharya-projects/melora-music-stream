import type { SearchTopResult } from "@/features/search/types"
import type { Song } from "@/shared/types"

export const topResultKey = (prefix: string, top: SearchTopResult): string =>
    `${prefix}:${top.type}:${top.id ?? top.name ?? ""}`

export const topResultToSong = (top: SearchTopResult): Song | null =>
    top.id
        ? {
              id: top.id,
              title: top.title ?? "",
              uploader: top.uploader ?? "",
              thumbnail: top.thumbnail ?? "",
              duration: top.duration ?? 0,
              created_at: "",
          }
        : null
