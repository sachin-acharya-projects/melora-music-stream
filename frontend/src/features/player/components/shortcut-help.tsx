import { Keyboard } from "lucide-react"
import { useRef, useState } from "react"

import { useClickOutside } from "@/shared/hooks/use-click-outside"
import { cn } from "@/shared/lib/cn"

const SHORTCUTS: { keys: string[]; label: string }[] = [
    { keys: ["Space"], label: "Play / pause" },
    { keys: ["←", "→"], label: "Seek 10s" },
    { keys: ["↑", "↓"], label: "Volume" },
    { keys: ["N", "P"], label: "Next / previous" },
]

export function ShortcutHelp() {
    const [open, setOpen] = useState(false)
    const ref = useRef<HTMLDivElement>(null)

    useClickOutside(ref, () => setOpen(false), open)

    return (
        <div ref={ref} className='relative shrink-0'>
            <button
                type='button'
                onClick={() => setOpen((v) => !v)}
                aria-expanded={open}
                aria-label='Keyboard shortcuts'
                className={cn(
                    "focus-visible:ring-ring text-ink-400 hover:bg-ink-100 hover:text-ink-600 dark:hover:text-ink-200 cursor-pointer rounded-full p-2 transition-colors focus-visible:ring-2 focus-visible:outline-none dark:hover:bg-white/5",
                    open && "bg-ink-100 text-ink-600 dark:text-ink-200 dark:bg-white/5",
                )}
                title='Keyboard shortcuts'
            >
                <Keyboard className='size-5' />
            </button>
            {open && (
                <div className='border-ink-100 absolute top-full right-0 z-30 mt-2 w-52 rounded-xl border bg-white p-3 shadow-xl dark:border-white/10 dark:bg-black'>
                    <h4 className='mb-2 text-sm font-bold dark:text-white'>Keyboard shortcuts</h4>
                    <div className='flex flex-col gap-2'>
                        {SHORTCUTS.map((shortcut) => (
                            <div
                                key={shortcut.label}
                                className='flex items-center justify-between gap-3'
                            >
                                <span className='text-fg-muted text-xs'>{shortcut.label}</span>
                                <span className='flex items-center gap-1'>
                                    {shortcut.keys.map((key) => (
                                        <kbd
                                            key={key}
                                            className='border-line bg-ink-50 text-ink-600 dark:text-ink-200 rounded-sm border px-1.5 py-0.5 font-mono text-[10px] font-medium dark:bg-white/5'
                                        >
                                            {key}
                                        </kbd>
                                    ))}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    )
}
