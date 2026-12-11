import { Edit2, Eye, EyeOff, Settings, Trash2, Users } from "lucide-react"

import type { PlaylistDetailController } from "@/features/playlists/hooks/use-playlist-detail"
import { MENU_ITEM, OUTLINE_BUTTON } from "@/features/playlists/lib/styles"
import { DropdownMenu } from "@/shared/ui/dropdown-menu"
import { DropdownMenuItem } from "@/shared/ui/dropdown-menu-item"

const ICON = "h-4 w-4 text-primary"

export function PlaylistManageMenu({ detail }: { detail: PlaylistDetailController }) {
    const { playlist, isOwner } = detail
    if (!playlist) return null
    const isPublic = playlist.visibility === "public"

    return (
        <DropdownMenu
            trigger={
                <button type='button' className={OUTLINE_BUTTON} title='Manage playlist'>
                    <Settings className='size-4' /> Manage
                </button>
            }
            className='dark:bg-card w-56 rounded-xl p-1 whitespace-nowrap'
        >
            {isOwner && (
                <DropdownMenuItem
                    className={MENU_ITEM}
                    disabled={detail.isUpdating}
                    onSelect={detail.toggleVisibility}
                >
                    {isPublic ? <EyeOff className={ICON} /> : <Eye className={ICON} />}
                    {detail.isUpdating ? "Saving..." : isPublic ? "Make Private" : "Make Public"}
                </DropdownMenuItem>
            )}
            {isOwner && (
                <DropdownMenuItem className={MENU_ITEM} onSelect={() => detail.setDialog("rename")}>
                    <Edit2 className={ICON} /> Rename
                </DropdownMenuItem>
            )}
            {isOwner && (
                <DropdownMenuItem
                    className={MENU_ITEM}
                    disabled={detail.isTogglingCollaborative}
                    onSelect={detail.toggleCollaborative}
                >
                    <Users className={ICON} />
                    {detail.isTogglingCollaborative
                        ? "Saving..."
                        : playlist.is_collaborative
                          ? "Disable Collaboration"
                          : "Enable Collaboration"}
                </DropdownMenuItem>
            )}
            <DropdownMenuItem
                className={MENU_ITEM}
                onSelect={() => detail.setDialog("collaborators")}
            >
                <Users className={ICON} /> Manage Collaborators
            </DropdownMenuItem>
            {isOwner && (
                <DropdownMenuItem
                    className={MENU_ITEM}
                    destructive
                    onSelect={() => detail.setDialog("delete")}
                >
                    <Trash2 className={ICON} /> Delete Playlist
                </DropdownMenuItem>
            )}
        </DropdownMenu>
    )
}
