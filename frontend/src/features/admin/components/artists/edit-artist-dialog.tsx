import { useState } from "react"

import { AdminField } from "@/features/admin/components/common/admin-field"
import { AdminFormDialog } from "@/features/admin/components/common/admin-form-dialog"
import { useAdminArtistActions } from "@/features/admin/hooks/use-admin"
import type { AdminArtist } from "@/features/admin/types"

export function EditArtistDialog({
    artist,
    onClose,
}: {
    artist: AdminArtist
    onClose: () => void
}) {
    const [name, setName] = useState(artist.name)
    const [bio, setBio] = useState(artist.bio ?? "")
    const [genres, setGenres] = useState((artist.genres ?? []).join(", "))
    const [thumbnailUrl, setThumbnailUrl] = useState(artist.thumbnail_url ?? "")
    const { updateArtist } = useAdminArtistActions()

    const handleSave = async () => {
        await updateArtist.mutateAsync({
            id: artist.id,
            update: {
                name: name.trim() || undefined,
                bio: bio.trim() || undefined,
                genres: genres
                    .split(",")
                    .map((genre) => genre.trim())
                    .filter(Boolean),
                thumbnail_url: thumbnailUrl.trim() || undefined,
            },
        })
        onClose()
    }

    return (
        <AdminFormDialog
            title={`Edit ${artist.name}`}
            onClose={onClose}
            onSubmit={handleSave}
            submitLabel='Save'
            isPending={updateArtist.isPending}
        >
            <div className='flex flex-col gap-4'>
                <AdminField label='Name' value={name} onChange={setName} />
                <AdminField
                    label='Genres'
                    value={genres}
                    onChange={setGenres}
                    placeholder='rock, electronic, ...'
                />
                <AdminField label='Thumbnail URL' value={thumbnailUrl} onChange={setThumbnailUrl} />
                <AdminField label='Bio' multiline value={bio} onChange={setBio} />
            </div>
        </AdminFormDialog>
    )
}
