import { AdminActionButton } from "@/features/admin/components/common/admin-action-button"
import { AdminBadge } from "@/features/admin/components/common/admin-badge"
import { AdminListRow } from "@/features/admin/components/common/admin-list-row"
import { AdminThumb } from "@/features/admin/components/admin-thumb"
import type { AdminArtist } from "@/features/admin/types"
import { EyeOff, Pencil, Star, Trash2 } from "lucide-react"

interface AdminArtistRowProps {
    artist: AdminArtist
    busy: { feature: boolean; publish: boolean }
    onToggleFeature: () => void
    onTogglePublished: () => void
    onEdit: () => void
    onDelete: () => void
}

export function AdminArtistRow({
    artist,
    busy,
    onToggleFeature,
    onTogglePublished,
    onEdit,
    onDelete,
}: AdminArtistRowProps) {
    return (
        <AdminListRow
            media={
                <AdminThumb
                    src={artist.thumbnail_url}
                    alt={artist.name}
                    className='h-12 w-12 rounded-xl'
                />
            }
            title={artist.name}
            badges={
                <>
                    {artist.is_featured && <AdminBadge kind='featured' />}
                    <AdminBadge kind={artist.is_published ? "published" : "hidden"} />
                    {artist.is_from_youtube && <AdminBadge kind='youtube' />}
                </>
            }
            subtitle={(artist.genres ?? []).join(", ") || "No genres"}
            actions={
                <>
                    <AdminActionButton
                        label={artist.is_featured ? "Unfeature" : "Feature"}
                        tone={artist.is_featured ? "purple" : "neutral"}
                        hover='purple'
                        aria-pressed={artist.is_featured}
                        onClick={onToggleFeature}
                        disabled={busy.feature}
                    >
                        <Star className='h-4 w-4' aria-hidden />
                    </AdminActionButton>
                    <AdminActionButton
                        label={artist.is_published ? "Hide" : "Publish"}
                        tone={artist.is_published ? "neutral" : "green"}
                        hover='amber'
                        onClick={onTogglePublished}
                        disabled={busy.publish}
                    >
                        {artist.is_published ? (
                            <EyeOff className='h-4 w-4' aria-hidden />
                        ) : (
                            <span className='text-sm'>Publish</span>
                        )}
                    </AdminActionButton>
                    <AdminActionButton label='Edit' hover='blue' onClick={onEdit}>
                        <Pencil className='h-4 w-4' aria-hidden />
                    </AdminActionButton>
                    <AdminActionButton label='Delete' hover='red' onClick={onDelete}>
                        <Trash2 className='h-4 w-4' aria-hidden />
                    </AdminActionButton>
                </>
            }
        />
    )
}
