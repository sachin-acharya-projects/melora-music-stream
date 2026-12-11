import type { LucideIcon } from "lucide-react"
import type { MouseEvent, ReactNode, Ref } from "react"

import type { Song } from "@/shared/types"

export interface SongRowAction {
    label: string
    icon: LucideIcon
    onClick: () => void
}

export type SongRowSong = Pick<Song, "id" | "title" | "uploader" | "thumbnail" | "duration">

export interface SongRowProps {
    song: SongRowSong
    /** list: compact row · grid: card · queue: now-playing queue entry */
    variant?: "list" | "grid" | "queue"
    /** Play this song (thumbnail play button; also the row action unless `onActivate`). */
    onPlay: () => void
    /** Row activation (click / Enter). Defaults to `onPlay`. Used for selection. */
    onActivate?: (event: MouseEvent) => void
    /** Secondary buttons (add to queue, download, ...). */
    actions?: SongRowAction[]
    /** Extra content at the end of the row (menus, badges). */
    trailing?: ReactNode
    /** Extra line under the artist name. */
    meta?: ReactNode
    selected?: boolean
    /** Currently playing entry (queue variant). */
    active?: boolean
    playing?: boolean
    /** When set, the row is a framer-motion Reorder.Item with a drag handle. */
    reorderValue?: unknown
    activeRef?: Ref<HTMLButtonElement>
    className?: string
}
