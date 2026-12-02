import { ImportUrlDialog } from "@/features/admin/components/songs/import-url-dialog"
import { useAdminSongImport } from "@/features/admin/hooks/use-admin"

export function ImportSongDialog({ onClose }: { onClose: () => void }) {
    const importSong = useAdminSongImport()
    return (
        <ImportUrlDialog
            title='Import a song'
            description='Paste a YouTube video URL or a raw video ID.'
            placeholder='https://www.youtube.com/watch?v=...'
            submitLabel='Import'
            emptyError='Enter a YouTube video ID or URL'
            isPending={importSong.isPending}
            onImport={(url) => importSong.mutateAsync(url)}
            onClose={onClose}
        />
    )
}
