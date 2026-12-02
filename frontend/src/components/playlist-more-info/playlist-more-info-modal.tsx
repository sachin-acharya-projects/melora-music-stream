import { formatDuration } from "@/lib/utils"
import { type PlaylistDetail } from "@/types"
import { X } from "lucide-react"
import { useEffect } from "react"

interface PlaylistMoreInfoModalProps {
    playlist: PlaylistDetail
    onClose: () => void
}

export function PlaylistMoreInfoModal({ playlist, onClose }: PlaylistMoreInfoModalProps) {
    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") onClose()
        }
        document.addEventListener("keydown", onKeyDown)
        return () => document.removeEventListener("keydown", onKeyDown)
    }, [onClose])

    return (
        <div
            className='z-modal fixed inset-0 flex items-center justify-center bg-black/50 p-4'
            onClick={onClose}
        >
            <div
                className='bg-surface-2 border-border max-h-[80vh] w-full max-w-lg overflow-y-auto rounded-2xl border p-6 shadow-2xl'
                onClick={(e) => e.stopPropagation()}
            >
                <div className='mb-4 flex items-center justify-between'>
                    <h3 className='font-bold text-inherit'>More Info</h3>
                    <button
                        onClick={onClose}
                        className='text-muted-foreground hover:bg-surface-3 cursor-pointer rounded-full p-1'
                    >
                        <X className='h-5 w-5' />
                    </button>
                </div>

                {playlist.description && (
                    <p className='text-muted-foreground whitespace-pre-line'>
                        {playlist.description}
                    </p>
                )}

                <div className='mt-4 flex flex-wrap gap-2'>
                    <span className='bg-surface-2 text-muted-foreground rounded-xl px-3 py-2'>
                        {playlist.total_songs} {playlist.total_songs === 1 ? "song" : "songs"} ·{""}
                        {formatDuration(playlist.total_duration)}
                    </span>
                    <span className='bg-surface-2 text-muted-foreground rounded-xl px-3 py-2'>
                        {playlist.visibility === "public" ? "Public" : "Private"}
                    </span>
                    {playlist.is_collaborative && (
                        <span className='bg-surface-2 text-muted-foreground rounded-xl px-3 py-2'>
                            Collaborative
                        </span>
                    )}
                </div>
            </div>
        </div>
    )
}
