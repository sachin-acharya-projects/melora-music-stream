import { Reorder, useDragControls } from "framer-motion"

import { DragHandle } from "@/shared/ui/song-row/drag-handle"
import { SongRowList } from "@/shared/ui/song-row/song-row-list"
import { SongRowQueue } from "@/shared/ui/song-row/song-row-queue"
import type { SongRowProps } from "@/shared/ui/song-row/types"

export function ReorderableSongRow(props: SongRowProps) {
    const controls = useDragControls()
    const handle = <DragHandle controls={controls} />
    return (
        <Reorder.Item
            value={props.reorderValue}
            dragListener={false}
            dragControls={controls}
            className='w-full'
        >
            {props.variant === "queue" ? (
                <SongRowQueue {...props} handle={handle} />
            ) : (
                <SongRowList {...props} handle={handle} />
            )}
        </Reorder.Item>
    )
}
