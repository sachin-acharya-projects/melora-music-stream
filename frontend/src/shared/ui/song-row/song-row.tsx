import { ReorderableSongRow } from "@/shared/ui/song-row/reorderable-song-row"
import { SongRowGrid } from "@/shared/ui/song-row/song-row-grid"
import { SongRowList } from "@/shared/ui/song-row/song-row-list"
import { SongRowQueue } from "@/shared/ui/song-row/song-row-queue"
import type { SongRowProps } from "@/shared/ui/song-row/types"

/**
 * The one song row: `list` and `grid` (browse/search/playlists, optionally
 * selectable) and `queue` (now playing). Pass `reorderValue` to make it a
 * draggable item inside a framer-motion `Reorder.Group`.
 */
export function SongRow(props: SongRowProps) {
    if (props.reorderValue !== undefined) return <ReorderableSongRow {...props} />
    if (props.variant === "grid") return <SongRowGrid {...props} />
    if (props.variant === "queue") return <SongRowQueue {...props} />
    return <SongRowList {...props} />
}
