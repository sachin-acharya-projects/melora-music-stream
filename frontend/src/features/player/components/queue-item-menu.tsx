import { cn } from "@/shared/lib/cn"
import { DropdownMenu } from "@/shared/ui/dropdown-menu"
import { DropdownMenuItem } from "@/shared/ui/dropdown-menu-item"
import { DropdownMenuSeparator } from "@/shared/ui/dropdown-menu-separator"
import { Download, ListPlus, MoreHorizontal, Plus, Trash2 } from "lucide-react"
import { useState } from "react"

interface QueueItemMenuProps {
    title: string
    onPlayNext: () => void
    onAddToPlaylist: () => void
    onDownload: () => void
    onRemove: () => void
}

export function QueueItemMenu({
    title,
    onPlayNext,
    onAddToPlaylist,
    onDownload,
    onRemove,
}: QueueItemMenuProps) {
    const [open, setOpen] = useState(false)
    return (
        <div className='relative z-10 shrink-0'>
            <DropdownMenu
                open={open}
                onOpenChange={setOpen}
                className='w-52 rounded-xl p-1'
                trigger={
                    <button
                        type='button'
                        aria-label={`More actions for ${title}`}
                        title='More actions'
                        className={cn(
                            "text-ink-400 hover:text-primary focus-visible:ring-ring flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg transition-colors hover:bg-black/5 focus-visible:ring-2 focus-visible:outline-none dark:hover:bg-white/5",
                            open && "text-primary bg-black/5 dark:bg-white/5",
                        )}
                    >
                        <MoreHorizontal className='h-4 w-4' />
                    </button>
                }
            >
                <DropdownMenuItem onSelect={onPlayNext} className='gap-2.5 rounded-lg py-2'>
                    <ListPlus className='h-4 w-4' /> Play next
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={onAddToPlaylist} className='gap-2.5 rounded-lg py-2'>
                    <Plus className='h-4 w-4' /> Add to playlist
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={onDownload} className='gap-2.5 rounded-lg py-2'>
                    <Download className='h-4 w-4' /> Download
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                    onSelect={onRemove}
                    destructive
                    className='gap-2.5 rounded-lg py-2'
                >
                    <Trash2 className='h-4 w-4' /> Remove from queue
                </DropdownMenuItem>
            </DropdownMenu>
        </div>
    )
}
