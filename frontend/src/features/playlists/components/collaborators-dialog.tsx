import { Users, X } from "lucide-react"

import { CollaboratorInvite } from "@/features/playlists/components/collaborator-invite"
import { useCollaborators } from "@/features/playlists/hooks/use-playlists"
import { Avatar } from "@/shared/ui/avatar"
import { Dialog } from "@/shared/ui/dialog"
import { Spinner } from "@/shared/ui/spinner"

interface CollaboratorsDialogProps {
    playlistId: string
    canManage: boolean
    onClose: () => void
}

export function CollaboratorsDialog({ playlistId, canManage, onClose }: CollaboratorsDialogProps) {
    const { collaborators, isLoading, addCollaborator, isAdding, removeCollaborator } =
        useCollaborators(playlistId)

    return (
        <Dialog
            open
            onOpenChange={(open) => !open && onClose()}
            title={
                <span className='flex items-center gap-2'>
                    <Users className='text-primary-hover size-5' /> Collaborators
                </span>
            }
            className='dark:bg-card max-w-lg shadow-xl'
        >
            {canManage && (
                <CollaboratorInvite
                    collaborators={collaborators}
                    isAdding={isAdding}
                    onInvite={async (user, role) => {
                        await addCollaborator({ userId: user.id, role })
                    }}
                />
            )}

            <div className='flex flex-col gap-2'>
                {isLoading ? (
                    <div className='flex justify-center py-8'>
                        <Spinner />
                    </div>
                ) : collaborators.length === 0 ? (
                    <p className='text-ink-500 py-6 text-center text-sm'>
                        No collaborators yet. Invite someone to edit this playlist together.
                    </p>
                ) : (
                    collaborators.map((collab) => (
                        <div
                            key={collab.user_id}
                            className='flex items-center gap-3 rounded-xl border p-3 dark:border-white/10'
                        >
                            <Avatar
                                src={collab.avatar_url}
                                name={collab.display_name || collab.username}
                                size={36}
                            />
                            <div className='min-w-0 flex-1'>
                                <p className='truncate text-sm font-medium dark:text-white'>
                                    {collab.display_name || collab.username}
                                </p>
                                <p className='text-ink-500 truncate text-xs'>@{collab.username}</p>
                            </div>
                            <span className='bg-ink-100 text-ink-500 dark:text-ink-400 rounded-full px-2 py-0.5 text-xs font-medium capitalize dark:bg-white/10'>
                                {collab.role}
                            </span>
                            {canManage && (
                                <button
                                    type='button'
                                    onClick={() => removeCollaborator(collab.user_id)}
                                    className='text-ink-400 hover:text-primary focus-visible:ring-ring cursor-pointer rounded-sm transition-colors focus-visible:ring-2 focus-visible:outline-none'
                                    title='Remove collaborator'
                                    aria-label={`Remove ${collab.display_name || collab.username}`}
                                >
                                    <X className='size-4' />
                                </button>
                            )}
                        </div>
                    ))
                )}
            </div>
        </Dialog>
    )
}
