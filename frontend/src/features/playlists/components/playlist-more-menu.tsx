import { Download, GitMerge, Share2, Sparkles } from "lucide-react"
import type { ReactNode } from "react"

import type { PlaylistMenuController } from "@/features/playlists/hooks/use-playlist-menu"
import { MENU_ITEM } from "@/features/playlists/lib/styles"
import type { Playlist } from "@/shared/types"
import { DropdownMenu } from "@/shared/ui/dropdown-menu"
import { DropdownMenuItem } from "@/shared/ui/dropdown-menu-item"

interface PlaylistMoreMenuProps {
    playlist: Playlist
    menu: PlaylistMenuController
    trigger: ReactNode
}

const ICON = "h-4 w-4 text-primary"

export function PlaylistMoreMenu({ playlist, menu, trigger }: PlaylistMoreMenuProps) {
    return (
        <DropdownMenu
            open={menu.menuFor === playlist.id}
            onOpenChange={(open) => menu.setMenuFor(open ? playlist.id : null)}
            trigger={trigger}
            className='dark:bg-card w-48 rounded-xl p-1'
        >
            <DropdownMenuItem className={MENU_ITEM} onSelect={() => menu.downloadAll(playlist)}>
                <Download className={ICON} /> Download All
            </DropdownMenuItem>
            <DropdownMenuItem className={MENU_ITEM} onSelect={() => menu.openDedup(playlist)}>
                <Sparkles className={ICON} /> Deduplicate
            </DropdownMenuItem>
            <DropdownMenuItem className={MENU_ITEM} onSelect={() => menu.openMerge(playlist)}>
                <GitMerge className={ICON} /> Merge into…
            </DropdownMenuItem>
            <DropdownMenuItem
                className={MENU_ITEM}
                disabled={menu.isSharing}
                onSelect={() => void menu.share(playlist)}
            >
                <Share2 className={ICON} /> Copy Share Link
            </DropdownMenuItem>
        </DropdownMenu>
    )
}
