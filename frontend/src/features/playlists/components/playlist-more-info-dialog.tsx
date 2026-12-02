import type { PlaylistDetail } from "@/features/playlists/types"
import { formatDuration } from "@/shared/lib/format"
import { Dialog } from "@/shared/ui/dialog"

interface PlaylistMoreInfoDialogProps {
    playlist: PlaylistDetail
    onClose: () => void
}

const CHIP = "rounded-xl bg-ink-50 px-3 py-2 text-xs text-ink-600 dark:bg-white/5 dark:text-ink-300"

export function PlaylistMoreInfoDialog({ playlist, onClose }: PlaylistMoreInfoDialogProps) {
    return (
        <Dialog
            open
            onOpenChange={(open) => !open && onClose()}
            title='More Info'
            className='max-h-[80vh] max-w-lg overflow-y-auto'
        >
            {playlist.description && (
                <p className='text-ink-600 dark:text-ink-300 text-sm whitespace-pre-line'>
                    {playlist.description}
                </p>
            )}

            <div className='mt-4 flex flex-wrap gap-2'>
                <span className={CHIP}>
                    {playlist.total_songs} {playlist.total_songs === 1 ? "song" : "songs"} ·{" "}
                    {formatDuration(playlist.total_duration)}
                </span>
                <span className={CHIP}>
                    {playlist.visibility === "public" ? "Public" : "Private"}
                </span>
                {playlist.is_collaborative && <span className={CHIP}>Collaborative</span>}
            </div>
        </Dialog>
    )
}
