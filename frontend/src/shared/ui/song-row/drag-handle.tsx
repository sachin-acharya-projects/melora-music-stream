import type { DragControls } from "framer-motion"
import { GripVertical } from "lucide-react"

export function DragHandle({ controls }: { controls: DragControls }) {
    return (
        <div
            aria-hidden
            onPointerDown={(event) => controls.start(event)}
            className='drag-handle relative z-10 cursor-grab touch-none p-2 text-ink-400 hover:text-ink-600 active:cursor-grabbing dark:hover:text-ink-200'
        >
            <GripVertical className='h-4 w-4' />
        </div>
    )
}
