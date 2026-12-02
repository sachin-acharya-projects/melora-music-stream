import type { HistoryItem } from "@/features/history/types"
import type { Song } from "@/shared/types"

export const historyItemToSong = (item: HistoryItem): Song | null =>
    item.song
        ? {
              id: item.song.id,
              title: item.song.title ?? "",
              uploader: item.song.uploader ?? "",
              thumbnail: item.song.thumbnail ?? "",
              duration: item.song.duration ?? 0,
              created_at: item.played_at ?? "",
          }
        : null

export function formatHistoryDay(iso: string | null, now: Date = new Date()): string {
    if (!iso) return "Unknown"
    const d = new Date(iso)
    const yesterday = new Date(now)
    yesterday.setDate(now.getDate() - 1)
    if (d.toDateString() === now.toDateString()) return "Today"
    if (d.toDateString() === yesterday.toDateString()) return "Yesterday"
    return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })
}

export function formatHistoryTime(iso: string | null): string {
    if (!iso) return ""
    return new Date(iso).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })
}

/** Filters by title/artist and groups entries by the day they were played. */
export function groupHistoryByDay(
    items: HistoryItem[],
    filter: string,
    now: Date = new Date(),
): [string, HistoryItem[]][] {
    const needle = filter.toLowerCase()
    const filtered = needle
        ? items.filter(
              (item) =>
                  item.song?.title?.toLowerCase().includes(needle) ||
                  item.song?.uploader?.toLowerCase().includes(needle),
          )
        : items
    const map = new Map<string, HistoryItem[]>()
    for (const item of filtered) {
        const day = formatHistoryDay(item.played_at, now)
        const bucket = map.get(day) ?? []
        bucket.push(item)
        map.set(day, bucket)
    }
    return [...map.entries()]
}
