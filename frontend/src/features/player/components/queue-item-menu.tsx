import { cn } from "@/shared/lib/cn"
import { DropdownMenu, DropdownMenuItem, DropdownMenuSeparator } from "@/shared/ui/dropdown-menu"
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
                            "flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-gray-400 transition-colors hover:bg-black/5 hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none dark:hover:bg-white/5",
                            open && "bg-black/5 text-primary dark:bg-white/5",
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
                <DropdownMenuItem onSelect={onRemove} destructive className='gap-2.5 rounded-lg py-2'>
                    <Trash2 className='h-4 w-4' /> Remove from queue
                </DropdownMenuItem>
            </DropdownMenu>
        </div>
    )
}
