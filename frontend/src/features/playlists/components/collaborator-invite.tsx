import { playlistService } from "@/features/playlists/api"
import type {
    CollaboratorRole,
    PlaylistCollaborator,
    UserSearchResult,
} from "@/features/playlists/types"
import { useDebounce } from "@/shared/hooks/use-debounce"
import { Avatar } from "@/shared/ui/avatar"
import { useQuery } from "@tanstack/react-query"
import { Loader2, Search, UserPlus } from "lucide-react"
import { useState } from "react"

interface CollaboratorInviteProps {
    collaborators: PlaylistCollaborator[]
    isAdding: boolean
    onInvite: (user: UserSearchResult, role: CollaboratorRole) => Promise<void>
}

export function CollaboratorInvite({ collaborators, isAdding, onInvite }: CollaboratorInviteProps) {
    const [query, setQuery] = useState("")
    const [role, setRole] = useState<CollaboratorRole>("editor")
    const [error, setError] = useState("")
    const debouncedQuery = useDebounce(query.trim(), 300)
    const hasQuery = query.trim().length >= 2
    const searchQuery = useQuery({
        queryKey: ["user-search", debouncedQuery],
        queryFn: () => playlistService.searchUsers(debouncedQuery),
        enabled: debouncedQuery.length >= 2,
    })
    const results = searchQuery.isError ? [] : (searchQuery.data ?? [])
    const searching = hasQuery && (debouncedQuery !== query.trim() || searchQuery.isFetching)

    const handleInvite = async (user: UserSearchResult) => {
        setError("")
        try {
            await onInvite(user, role)
            setQuery("")
        } catch {
            setError("Could not add that user. They may already be a collaborator.")
        }
    }

    return (
        <div className='mb-5 flex flex-col gap-2'>
            <div className='flex gap-2'>
                <div className='relative flex-1'>
                    <Search className='text-ink-400 absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2' />
                    <input
                        type='text'
                        aria-label='Search users'
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder='Search users by name...'
                        className='bg-surface h-11 w-full rounded-xl border pr-4 pl-10 text-sm dark:border-white/10 dark:text-white'
                    />
                </div>
                <select
                    aria-label='Role'
                    value={role}
                    onChange={(e) => setRole(e.target.value as CollaboratorRole)}
                    className='bg-surface h-11 cursor-pointer rounded-xl border px-3 text-sm dark:border-white/10 dark:text-white'
                >
                    <option value='editor'>Editor</option>
                    <option value='viewer'>Viewer</option>
                </select>
            </div>
            {error && <p className='text-primary text-xs'>{error}</p>}
            {hasQuery && (
                <div className='overflow-hidden rounded-xl border dark:border-white/10'>
                    {searching ? (
                        <div className='text-ink-500 flex items-center justify-center gap-2 py-4 text-sm'>
                            <Loader2 className='h-4 w-4 animate-spin' /> Searching...
                        </div>
                    ) : results.length === 0 ? (
                        <p className='text-ink-500 py-4 text-center text-sm'>No users found</p>
                    ) : (
                        results.map((user) => {
                            const alreadyAdded = collaborators.some((c) => c.user_id === user.id)
                            return (
                                <div
                                    key={user.id}
                                    className='flex items-center gap-3 border-b p-3 last:border-b-0 dark:border-white/10'
                                >
                                    <Avatar
                                        src={user.avatar_url}
                                        name={user.display_name || user.username}
                                        size={32}
                                    />
                                    <div className='min-w-0 flex-1'>
                                        <p className='truncate text-sm font-medium dark:text-white'>
                                            {user.display_name || user.username}
                                        </p>
                                        <p className='text-ink-500 truncate text-xs'>
                                            @{user.username}
                                        </p>
                                    </div>
                                    <button
                                        type='button'
                                        onClick={() => handleInvite(user)}
                                        disabled={alreadyAdded || isAdding}
                                        className='bg-primary-hover hover:bg-primary-active focus-visible:ring-ring flex cursor-pointer items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium text-white transition-colors focus-visible:ring-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50'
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
    )
}
