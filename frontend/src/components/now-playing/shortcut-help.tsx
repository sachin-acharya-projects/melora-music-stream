import { cn } from "@/lib/utils"
import { Keyboard } from "lucide-react"
import { useEffect, useRef, useState } from "react"

const SHORTCUTS: { keys: string[]; label: string }[] = [
    { keys: ["Space"], label: "Play / pause" },
    { keys: ["←", "→"], label: "Seek 10s" },
    { keys: ["↑", "↓"], label: "Volume" },
    { keys: ["N", "P"], label: "Next / previous" },
]

export function ShortcutHelp() {
    const [open, setOpen] = useState(false)
    const ref = useRef<HTMLDivElement>(null)

    useEffect(() => {
        if (!open) return
        const handler = (e: MouseEvent) => {
            if (ref.current && !ref.current.contains(e.target as Node)) {
                setOpen(false)
            }
        }
        document.addEventListener("mousedown", handler)
        return () => document.removeEventListener("mousedown", handler)
    }, [open])

    return (
        <div ref={ref} className='relative shrink-0'>
            <button
                onClick={() => setOpen((v) => !v)}
                className={cn(
                    "text-muted-foreground hover:bg-secondary hover:text-foreground cursor-pointer rounded-full p-2 transition-colors",
                    open && "bg-secondary text-foreground",
                )}
                aria-label='Keyboard shortcuts'
                aria-expanded={open}
            >
                <Keyboard className='h-5 w-5' />
            </button>
            {open && (
                <div className='border-border bg-popover text-popover-foreground absolute top-full right-0 z-30 mt-2 w-52 rounded-lg border p-3 shadow-xl'>
                    <h4 className='text-foreground mb-2 text-sm font-bold'>Keyboard shortcuts</h4>
                    <div className='flex flex-col gap-2'>
                        {SHORTCUTS.map((shortcut) => (
                            <div
                                key={shortcut.label}
                                className='flex items-center justify-between gap-3'
                            >
                                <span className='text-muted-foreground text-xs'>
                                    {shortcut.label}
                                </span>
                                <span className='flex items-center gap-1'>
                                    {shortcut.keys.map((key) => (
                                        <kbd
                                            key={key}
                                            className='border-border bg-secondary text-foreground rounded border px-1.5 py-0.5 font-mono text-[10px] font-medium'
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
