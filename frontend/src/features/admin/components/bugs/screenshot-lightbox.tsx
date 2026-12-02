import { Dialog } from "@/shared/ui/dialog"
import { DialogClose } from "@/shared/ui/dialog-close"

export function ScreenshotLightbox({ src, onClose }: { src: string | null; onClose: () => void }) {
    return (
        <Dialog
            open={src !== null}
            onOpenChange={(open) => !open && onClose()}
            title='Reported screenshot, full size'
            hideHeader
            className='flex max-h-full max-w-none items-center justify-center border-0 bg-transparent p-0 shadow-none dark:bg-transparent'
        >
            {src && (
                <>
                    <img
                        src={src}
                        alt='Reported screenshot, full size'
                        draggable={false}
                        className='max-h-[90vh] max-w-full object-contain'
                    />
                    <div className='fixed top-4 right-4 flex items-center gap-2'>
                        <a
                            href={src}
                            target='_blank'
                            rel='noopener noreferrer'
                            className='cursor-pointer rounded-full bg-white/10 px-3 py-1.5 text-sm font-semibold text-white transition-colors hover:bg-white/20'
                        >
                            Open in new tab
                        </a>
                        <DialogClose className='bg-white/10 p-2 text-white hover:bg-white/20 dark:hover:bg-white/20' />
                    </div>
                </>
            )}
        </Dialog>
    )
}
