import { Button } from "@/components/ui/button"
import { Dialog } from "@/components/ui/dialog"
import { AlertCircle } from "lucide-react"

interface ConfirmationDialogProps {
    isOpen: boolean
    title: string
    message: string
    onConfirm: () => void
    onCancel: () => void
    confirmText?: string
    cancelText?: string
    type?: "danger" | "info"
}

export default function ConfirmationDialog({
    isOpen,
    title,
    message,
    onConfirm,
    onCancel,
    confirmText = "Confirm",
    cancelText = "Cancel",
    type = "danger",
}: ConfirmationDialogProps) {
    return (
        <Dialog
            open={isOpen}
            onClose={onCancel}
            title={
                <span className='flex items-center gap-2'>
                    <span
                        className={
                            type === "danger"
                                ? "text-destructive"
                                : "text-sky-600 dark:text-sky-400"
                        }
                    >
                        <AlertCircle className='h-5 w-5' aria-hidden />
                    </span>
                    {title}
                </span>
            }
            footer={
                <>
                    <Button variant='ghost' onClick={onCancel}>
                        {cancelText}
                    </Button>
                    <Button
                        variant={type === "danger" ? "destructive" : "primary"}
                        onClick={() => {
                            onConfirm()
                            onCancel()
                        }}
                    >
                        {confirmText}
                    </Button>
                </>
            }
        >
            <p className='text-muted-foreground text-sm'>{message}</p>
        </Dialog>
    )
}
