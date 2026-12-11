import type { FormEvent, ReactNode } from "react"

import { Dialog } from "@/shared/ui/dialog"
import { Spinner } from "@/shared/ui/spinner"

interface AdminFormDialogProps {
    title: string
    onClose: () => void
    onSubmit: () => void | Promise<void>
    submitLabel: string
    isPending: boolean
    children: ReactNode
}

/** Admin modal form on the shared Dialog: scrollable body, Cancel + submit footer. */
export function AdminFormDialog({
    title,
    onClose,
    onSubmit,
    submitLabel,
    isPending,
    children,
}: AdminFormDialogProps) {
    const handleSubmit = (event: FormEvent) => {
        event.preventDefault()
        // Mutation hooks surface errors as toasts; keep the dialog open on failure.
        Promise.resolve(onSubmit()).catch(() => undefined)
    }

    return (
        <Dialog
            open
            onOpenChange={(open) => !open && onClose()}
            title={title}
            className='flex max-h-[85vh] max-w-lg flex-col'
        >
            <form onSubmit={handleSubmit} className='-mx-6 -mb-6 flex min-h-0 flex-col'>
                <div className='overflow-y-auto px-6 pb-5'>{children}</div>
                <div className='flex justify-end gap-3 px-6 pb-6'>
                    <button
                        type='button'
                        onClick={onClose}
                        className='text-ink-600 hover:bg-ink-100 focus-visible:ring-ring dark:text-ink-400 cursor-pointer rounded-xl px-4 py-2 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none dark:hover:bg-white/5'
                    >
                        Cancel
                    </button>
                    <button
                        type='submit'
                        disabled={isPending}
                        className='bg-primary-hover focus-visible:ring-ring flex cursor-pointer items-center gap-2 rounded-xl px-6 py-2 text-sm font-bold text-white shadow-lg transition-all hover:scale-105 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none active:scale-95 disabled:cursor-wait disabled:opacity-60'
                    >
                        {isPending && <Spinner size='sm' className='text-white' label='Saving' />}
                        {submitLabel}
                    </button>
                </div>
            </form>
        </Dialog>
    )
}
