import { useState } from "react"
import { toast } from "react-toastify"

import { AdminField } from "@/features/admin/components/common/admin-field"
import { AdminFormDialog } from "@/features/admin/components/common/admin-form-dialog"

interface ImportUrlDialogProps {
    title: string
    description: string
    placeholder: string
    submitLabel: string
    emptyError: string
    isPending: boolean
    onImport: (url: string) => Promise<unknown>
    onClose: () => void
}

/** One-field "paste a YouTube URL" import form (single song or playlist). */
export function ImportUrlDialog({
    title,
    description,
    placeholder,
    submitLabel,
    emptyError,
    isPending,
    onImport,
    onClose,
}: ImportUrlDialogProps) {
    const [url, setUrl] = useState("")

    const handleSubmit = async () => {
        if (!url.trim()) {
            toast.error(emptyError)
            return
        }
        await onImport(url.trim())
        onClose()
    }

    return (
        <AdminFormDialog
            title={title}
            onClose={onClose}
            onSubmit={handleSubmit}
            submitLabel={submitLabel}
            isPending={isPending}
        >
            <p className='text-fg-muted mb-3 text-sm'>{description}</p>
            <AdminField
                label='YouTube URL'
                hideLabel
                value={url}
                onChange={setUrl}
                placeholder={placeholder}
            />
        </AdminFormDialog>
    )
}
