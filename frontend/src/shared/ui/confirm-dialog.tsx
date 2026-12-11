import { AlertCircle } from "lucide-react"

import { cn } from "@/shared/lib/cn"
import { Button } from "@/shared/ui/button"
import { Dialog } from "@/shared/ui/dialog"
import { DialogClose } from "@/shared/ui/dialog-close"

interface ConfirmDialogProps {
    isOpen: boolean
    title: string
    message: string
    onConfirm: () => void
    onCancel: () => void
    confirmText?: string
    cancelText?: string
    type?: "danger" | "info"
}

export function ConfirmDialog({
    isOpen,
    title,
    message,
    onConfirm,
    onCancel,
    confirmText = "Confirm",
    cancelText = "Cancel",
    type = "danger",
}: ConfirmDialogProps) {
    return (
        <Dialog
            open={isOpen}
            onOpenChange={(open) => !open && onCancel()}
            title={title}
            description={message}
            hideHeader
        >
            <div className='flex items-start gap-4'>
                <div
                    className={cn(
                        "rounded-full p-3",
                        type === "danger"
                            ? "bg-primary-soft text-primary-hover dark:bg-primary/10"
                            : "bg-blue-50 text-blue-600 dark:bg-blue-500/10",
                    )}
                >
                    <AlertCircle className='size-6' aria-hidden />
                </div>
                <div className='flex-1'>
                    <h3 className='text-lg font-bold' aria-hidden>
                        {title}
                    </h3>
                    <p className='text-fg-muted mt-2 text-sm'>{message}</p>
                </div>
                <DialogClose />
            </div>

            <div className='mt-8 flex justify-end gap-3'>
                <Button variant='ghost' className='font-medium' onClick={onCancel}>
                    {cancelText}
                </Button>
                <Button
                    className={cn(
                        "px-6 hover:scale-105",
                        type === "info" && "bg-blue-600 hover:bg-blue-700",
                    )}
                    onClick={() => {
                        onConfirm()
                        onCancel()
                    }}
                >
                    {confirmText}
                </Button>
            </div>
        </Dialog>
    )
}
