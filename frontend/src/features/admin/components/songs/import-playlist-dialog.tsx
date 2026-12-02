import { ImportUrlDialog } from "@/features/admin/components/songs/import-url-dialog"
import { useAdminPlaylistImport } from "@/features/admin/hooks/use-admin"

export function ImportPlaylistDialog({ onClose }: { onClose: () => void }) {
    const importPlaylist = useAdminPlaylistImport()
    return (
        <ImportUrlDialog
            title='Import playlist into the catalog'
            description='Every song in the playlist is added to the catalog. Songs already in the library are skipped.'
            placeholder='https://www.youtube.com/playlist?list=...'
            submitLabel='Import playlist'
            emptyError='Enter a YouTube playlist URL'
            isPending={importPlaylist.isPending}
            onImport={(url) => importPlaylist.mutateAsync(url)}
            onClose={onClose}
        />
    )
}
