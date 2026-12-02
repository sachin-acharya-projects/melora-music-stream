import { AdminThumb } from "@/features/admin/components/admin-thumb"
import { AdminActionButton } from "@/features/admin/components/common/admin-action-button"
import { AdminBadge } from "@/features/admin/components/common/admin-badge"
import { AdminListRow } from "@/features/admin/components/common/admin-list-row"
import type { AdminSong } from "@/features/admin/types"
import { formatDuration } from "@/shared/lib/format"
import { EyeOff, Pencil, PlayCircle, Star, Trash2 } from "lucide-react"

interface AdminSongRowProps {
    song: AdminSong
    busy: { feature: boolean; publish: boolean }
    onOpen: () => void
    onToggleFeature: () => void
    onTogglePublished: () => void
    onEdit: () => void
    onDelete: () => void
}

export function AdminSongRow({
    song,
    busy,
    onOpen,
    onToggleFeature,
    onTogglePublished,
    onEdit,
    onDelete,
}: AdminSongRowProps) {
    return (
        <AdminListRow
            media={
                <AdminThumb
                    src={song.thumbnail}
                    alt={song.title}
                    variant='song'
                    className='h-12 w-20 rounded-xl'
                />
            }
            title={song.title}
            badges={
                <>
                    {song.is_featured && <AdminBadge kind='featured' />}
                    <AdminBadge kind={song.is_published ? "published" : "hidden"} />
                </>
            }
            subtitle={`${song.uploader} · ${formatDuration(song.duration)}`}
            actions={
                <>
                    <AdminActionButton label='Open on YouTube' hover='red' onClick={onOpen}>
                        <PlayCircle className='h-4 w-4' aria-hidden />
                    </AdminActionButton>
                    <AdminActionButton
                        label={song.is_featured ? "Unfeature" : "Feature"}
                        tone={song.is_featured ? "purple" : "neutral"}
                        hover='purple'
                        aria-pressed={song.is_featured}
                        onClick={onToggleFeature}
                        disabled={busy.feature}
                    >
                        <Star className='h-4 w-4' aria-hidden />
                    </AdminActionButton>
                    <AdminActionButton
                        label={song.is_published ? "Hide" : "Publish"}
                        tone={song.is_published ? "neutral" : "green"}
                        hover='amber'
                        onClick={onTogglePublished}
                        disabled={busy.publish}
                    >
                        {song.is_published ? (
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
