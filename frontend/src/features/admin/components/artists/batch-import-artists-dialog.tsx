import { useState } from "react"
import { toast } from "react-toastify"

import { AdminField } from "@/features/admin/components/common/admin-field"
import { AdminFormDialog } from "@/features/admin/components/common/admin-form-dialog"
import { useBatchImportArtists } from "@/features/admin/hooks/use-admin"
import { parseBatchLines, summarizeBatch } from "@/features/admin/lib/batch-import"

const MAX_BATCH = 50

export function BatchImportArtistsDialog({
    onClose,
    onDone,
}: {
    onClose: () => void
    onDone: () => void
}) {
    const [items, setItems] = useState("")
    const [thumbnail, setThumbnail] = useState("")
    const [result, setResult] = useState<string | null>(null)
    const batchImport = useBatchImportArtists()

    const handleSubmit = async () => {
        const lines = parseBatchLines(items)
        if (lines.length === 0) {
            toast.error("Enter at least one artist name or URL")
            return
        }
        if (lines.length > MAX_BATCH) {
            toast.error(`Maximum ${MAX_BATCH} artists per batch`)
            return
        }
        const response = await batchImport.mutateAsync({
            items: lines,
            thumbnail: thumbnail.trim() || null,
        })
        setResult(summarizeBatch(response))
        onDone()
    }

    return (
        <AdminFormDialog
            title='Batch import artists'
            onClose={onClose}
            onSubmit={handleSubmit}
            submitLabel='Import batch'
            isPending={batchImport.isPending}
        >
            <p className='text-fg-muted mb-3 text-sm'>
                One per line — an artist name, a YouTube channel ID, or a channel URL (e.g.{" "}
                <code className='rounded-sm bg-black/5 px-1 dark:bg-white/10'>@dafpunk</code>).
            </p>
            <div className='mb-3'>
                <AdminField
                    label='Artists to import'
                    hideLabel
                    multiline
                    rows={6}
                    value={items}
                    onChange={setItems}
                    placeholder={"Daft Punk\n@radiohead\nUC98wRBoFyB4QxFQvE4DxXzA"}
                />
            </div>
            <AdminField
                label='Optional shared thumbnail URL'
                hideLabel
                value={thumbnail}
                onChange={setThumbnail}
                placeholder='Optional shared thumbnail URL'
            />
            {result && (
                <p
                    role='status'
                    className='mt-4 rounded-xl bg-green-50 px-3 py-2 text-sm text-green-700 dark:bg-green-950 dark:text-green-400'
                >
                    {result}
                </p>
            )}
        </AdminFormDialog>
    )
}
