import { AnimatePresence, motion } from "framer-motion"
import { X } from "lucide-react"

interface AdminModalProps {
    isOpen: boolean
    title: string
    onClose: () => void
    children: React.ReactNode
}

export default function AdminModal({ isOpen, title, onClose, children }: AdminModalProps) {
    if (!isOpen) return null

    return (
        <AnimatePresence>
            <div className='z-modal fixed inset-0 flex items-center justify-center p-4'>
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={onClose}
                    className='absolute inset-0 bg-black/60 backdrop-blur-sm'
                />
                <motion.div
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.9, opacity: 0 }}
                    className='bg-card border-border relative flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border shadow-2xl'
                >
                    <div className='border-border flex items-center justify-between border-b px-6 py-4'>
                        <h3 className='text-foreground text-lg font-bold'>{title}</h3>
                        <button
                            onClick={onClose}
                            aria-label='Close'
                            className='hover:bg-surface-2 text-muted-foreground cursor-pointer rounded-full p-1 transition-colors'
                        >
                            <X className='h-5 w-5' aria-hidden />
                        </button>
                    </div>
                    <div className='overflow-y-auto px-6 py-5'>{children}</div>
                </motion.div>
            </div>
        </AnimatePresence>
    )
}
