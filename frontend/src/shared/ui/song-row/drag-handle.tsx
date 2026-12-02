import type { DragControls } from "framer-motion"
import { GripVertical } from "lucide-react"

export function DragHandle({ controls }: { controls: DragControls }) {
    return (
        <div
            aria-hidden
            onPointerDown={(event) => controls.start(event)}
            className='drag-handle text-ink-400 hover:text-ink-600 dark:hover:text-ink-200 relative z-10 cursor-grab touch-none p-2 active:cursor-grabbing'
        >
            <GripVertical className='h-4 w-4' />
        </div>
    )
}
