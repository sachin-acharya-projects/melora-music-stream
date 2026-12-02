import Avatar from "@/components/ui/avatar/avatar"
import { useCollaborators } from "@/hooks/usePlaylists"
import { playlistService } from "@/services/playlist.service"
import { type CollaboratorRole, type UserSearchResult } from "@/types"
import { motion } from "framer-motion"
import { Loader2, Search, UserPlus, Users, X } from "lucide-react"
import { useEffect, useState } from "react"

interface CollaboratorsModalProps {
    playlistId: string
    canManage: boolean
    onClose: () => void
}

export function CollaboratorsModal({ playlistId, canManage, onClose }: CollaboratorsModalProps) {
    const { collaborators, isLoading, addCollaborator, isAdding, removeCollaborator } =
        useCollaborators(playlistId)
    const [query, setQuery] = useState("")
    const [results, setResults] = useState<UserSearchResult[]>([])
    const [searching, setSearching] = useState(false)
    const [role, setRole] = useState<CollaboratorRole>("editor")
    const [error, setError] = useState("")

    useEffect(() => {
        if (query.trim().length < 2) return
        let cancelled = false
        const timer = setTimeout(async () => {
            setSearching(true)
            try {
                const data = await playlistService.searchUsers(query)
                if (!cancelled) setResults(data)
            } catch {
                if (!cancelled) setResults([])
            } finally {
                if (!cancelled) setSearching(false)
            }
        }, 300)
        return () => {
            cancelled = true
            clearTimeout(timer)
        }
    }, [query])

    const handleInvite = async (user: UserSearchResult) => {
        setError("")
        try {
            await addCollaborator({ userId: user.id, role })
            setQuery("")
            setResults([])
        } catch {
            setError("Could not add that user. They may already be a collaborator.")
        }
    }

    return (
        <div
            className='z-modal fixed inset-0 flex items-center justify-center bg-black/50 p-4'
            onClick={onClose}
        >
            <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className='bg-card border-border w-full max-w-lg rounded-2xl border p-6 shadow-xl'
                onClick={(e) => e.stopPropagation()}
            >
                <div className='mb-4 flex items-center justify-between'>
                    <h2 className='flex items-center gap-2 font-bold text-inherit'>
                        <Users className='text-primary h-5 w-5' /> Collaborators
                    </h2>
                    <button
                        onClick={onClose}
                        className='text-muted-foreground hover:text-primary cursor-pointer transition-colors'
                    >
                        <X className='h-5 w-5' />
                    </button>
                </div>

                {canManage && (
                    <div className='mb-5'>
                        <div className='flex flex-col gap-2'>
                            <div className='flex gap-2'>
                                <div className='relative flex-1'>
                                    <Search className='text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2' />
                                    <input
                                        type='text'
                                        value={query}
                                        onChange={(e) => {
                                            setQuery(e.target.value)
                                            if (e.target.value.trim().length < 2) {
                                                setResults([])
                                            }
                                        }}
                                        placeholder='Search users by name...'
                                        autoFocus
                                        className='bg-card border-border h-11 w-full rounded-xl border pr-4 pl-10 text-inherit'
                                    />
                                </div>
                                <select
                                    value={role}
                                    onChange={(e) => setRole(e.target.value as CollaboratorRole)}
                                    className='bg-card border-border h-11 cursor-pointer rounded-xl border px-3 text-inherit'
                                >
                                    <option value='editor'>Editor</option>
                                    <option value='viewer'>Viewer</option>
                                </select>
                            </div>
                            {error && <p className='text-primary'>{error}</p>}
                            {query.trim().length >= 2 && (
                                <div className='border-border overflow-hidden rounded-xl border'>
                                    {searching ? (
                                        <div className='text-muted-foreground flex items-center justify-center gap-2 py-4'>
                                            <Loader2 className='h-4 w-4 animate-spin' />
                                            {""}
                                            Searching...
                                        </div>
                                    ) : results.length === 0 ? (
                                        <p className='text-muted-foreground py-4'>No users found</p>
                                    ) : (
                                        results.map((user) => {
                                            const alreadyAdded = collaborators.some(
                                                (c) => c.user_id === user.id,
                                            )
                                            return (
                                                <div
                                                    key={user.id}
                                                    className='border-border flex items-center gap-3 p-3 last:border-b-0'
                                                >
                                                    <Avatar
                                                        src={user.avatar_url}
                                                        name={user.display_name || user.username}
                                                        size={32}
                                                    />
                                                    <div className='min-w-0 flex-1'>
                                                        <p className='truncate font-medium text-inherit'>
                                                            {user.display_name || user.username}
                                                        </p>
                                                        <p className='text-muted-foreground truncate'>
                                                            @{user.username}
                                                        </p>
                                                    </div>
                                                    <button
                                                        onClick={() => handleInvite(user)}
                                                        disabled={alreadyAdded || isAdding}
                                                        className='bg-primary hover:bg-primary-hover flex cursor-pointer items-center gap-1 rounded-lg px-3 py-1.5 font-medium text-white transition-colors disabled:cursor-not-allowed disabled:opacity-50'
                                                    >
                                                        <UserPlus className='h-3.5 w-3.5' />
                                                        {alreadyAdded ? "Added" : "Invite"}
                                                    </button>
                                                </div>
                                            )
                                        })
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                )}

                <div className='flex flex-col gap-2'>
                    {isLoading ? (
                        <div className='flex justify-center py-8'>
                            <Loader2 className='text-primary h-6 w-6 animate-spin' />
                        </div>
                    ) : collaborators.length === 0 ? (
                        <p className='text-muted-foreground py-6'>
                            No collaborators yet. Invite someone to edit this playlist together.
                        </p>
                    ) : (
                        collaborators.map((collab) => (
                            <div
                                key={collab.user_id}
                                className='border-border flex items-center gap-3 rounded-xl border p-3'
                            >
                                <Avatar
                                    src={collab.avatar_url}
                                    name={collab.display_name || collab.username}
                                    size={36}
                                />
                                <div className='min-w-0 flex-1'>
                                    <p className='truncate font-medium text-inherit'>
                                        {collab.display_name || collab.username}
                                    </p>
                                    <p className='text-muted-foreground truncate'>
                                        @{collab.username}
                                    </p>
                                </div>
                                <span className='bg-surface-3 text-muted-foreground rounded-full px-2 py-0.5 font-medium capitalize'>
                                    {collab.role}
                                </span>
                                {canManage && (
                                    <button
                                        onClick={() => removeCollaborator(collab.user_id)}
                                        className='text-muted-foreground hover:text-primary cursor-pointer transition-colors'
                                        aria-label='Remove collaborator'
                                    >
                                        <X className='h-4 w-4' />
                                    </button>
                                )}
                            </div>
                        ))
                    )}
                </div>
            </motion.div>
        </div>
    )
}
