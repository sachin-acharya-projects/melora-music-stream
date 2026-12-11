import { useState } from "react"

import { AdminField } from "@/features/admin/components/common/admin-field"
import { AdminFormDialog } from "@/features/admin/components/common/admin-form-dialog"
import { useAdminSongActions } from "@/features/admin/hooks/use-admin"
import type { AdminSong } from "@/features/admin/types"

export function EditSongDialog({ song, onClose }: { song: AdminSong; onClose: () => void }) {
    const [title, setTitle] = useState(song.title)
    const [uploader, setUploader] = useState(song.uploader)
    const [thumbnail, setThumbnail] = useState(song.thumbnail ?? "")
    const { updateSong } = useAdminSongActions()

    const handleSave = async () => {
        await updateSong.mutateAsync({
            id: song.id,
            update: {
                title: title.trim() || undefined,
                uploader: uploader.trim() || undefined,
                thumbnail: thumbnail.trim() || undefined,
            },
        })
        onClose()
    }

    return (
        <AdminFormDialog
            title={`Edit "${song.title}"`}
            onClose={onClose}
            onSubmit={handleSave}
            submitLabel='Save'
            isPending={updateSong.isPending}
        >
            <div className='flex flex-col gap-4'>
                <AdminField label='Title' value={title} onChange={setTitle} />
                <AdminField label='Uploader' value={uploader} onChange={setUploader} />
                <AdminField label='Thumbnail URL' value={thumbnail} onChange={setThumbnail} />
            </div>
        </AdminFormDialog>
    )
}
