import { cn } from "@/shared/lib/cn"
import { X } from "lucide-react"
import { Dialog as DialogPrimitive } from "radix-ui"

export function DialogClose({ className }: { className?: string }) {
    return (
        <DialogPrimitive.Close
            aria-label='Close'
            className={cn(
                "text-ink-400 hover:bg-ink-100 focus-visible:ring-ring cursor-pointer rounded-full p-1 focus-visible:ring-2 focus-visible:outline-none dark:hover:bg-white/5",
                className,
            )}
        >
            <X className='h-5 w-5' />
        </DialogPrimitive.Close>
    )
}
