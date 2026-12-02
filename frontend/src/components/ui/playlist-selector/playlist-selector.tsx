import { type PlaylistOption } from "@/services/playlist.service"
import { AnimatePresence, motion } from "framer-motion"
import { ChevronDown } from "lucide-react"
import { useEffect, useMemo, useRef, useState } from "react"

interface PlaylistSelectorProps {
    playlists: PlaylistOption[]
    value: string
    onChange: (value: string) => void
    placeholder?: string
    className?: string
    showSuggestions?: boolean
}

export default function PlaylistSelector({
    playlists,
    value,
    onChange,
    placeholder = "Playlist name...",
    className = "",
    showSuggestions = true,
}: PlaylistSelectorProps) {
    const [isOpen, setIsOpen] = useState(false)
    const [openUpward, setOpenUpward] = useState(false)
    const containerRef = useRef<HTMLDivElement>(null)

    const suggestions = useMemo(() => {
        if (!showSuggestions) return []
        return playlists.filter((p) => p.name.toLowerCase().includes(value.toLowerCase()))
    }, [playlists, value, showSuggestions])

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setIsOpen(false)
            }
        }
        document.addEventListener("mousedown", handleClickOutside)
        return () => document.removeEventListener("mousedown", handleClickOutside)
    }, [])

    useEffect(() => {
        if (isOpen && containerRef.current) {
            const rect = containerRef.current.getBoundingClientRect()
            const spaceBelow = window.innerHeight - rect.bottom
            // If less than 200px below, open upwards
            setOpenUpward(spaceBelow < 200)
        }
    }, [isOpen])

    return (
        <div className={`relative ${className}`} ref={containerRef}>
            <div className='relative'>
                <input
                    type='text'
                    value={value}
                    onChange={(e) => {
                        onChange(e.target.value)
                        if (showSuggestions) setIsOpen(true)
                    }}
                    onFocus={() => {
                        if (showSuggestions) setIsOpen(true)
                    }}
                    className={`border-border bg-surface-2 focus-visible:outline-ring h-12 w-full rounded-lg border px-3 text-sm text-inherit focus-visible:outline-2 focus-visible:outline-offset-2 ${
                        showSuggestions ? "pr-10" : ""
                    }`}
                    placeholder={placeholder}
                />
                {showSuggestions && (
                    <button
                        type='button'
                        onClick={() => setIsOpen(!isOpen)}
                        className='text-muted-foreground hover:text-muted-foreground absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer p-1'
                    >
                        <ChevronDown
                            className={`h-4 w-4 transition-transform ${isOpen ? "rotate-180" : ""}`}
                        />
                    </button>
                )}
            </div>

            <AnimatePresence>
                {isOpen && suggestions.length > 0 && (
                    <motion.div
                        initial={{ opacity: 0, y: openUpward ? -10 : 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: openUpward ? -10 : 10 }}
                        className={`z-modal border-border bg-popover absolute left-0 max-h-48 w-full overflow-y-auto rounded-xl border p-1 shadow-xl ${
                            openUpward ? "bottom-full mb-2" : "top-full mt-2"
                        }`}
                    >
                        {suggestions.map((p) => (
                            <button
                                key={p.id}
                                type='button'
                                onClick={() => {
                                    onChange(p.name)
                                    setIsOpen(false)
                                }}
                                className='hover:bg-surface-3 flex w-full cursor-pointer items-center justify-between rounded-lg px-4 py-3 text-inherit'
                            >
                                <span className='truncate capitalize'>{p.name}</span>
                                {/* <span className='ml-2 shrink-0 text-muted-foreground font-bold uppercase'>
                                    Existing
                                </span> */}
                            </button>
                        ))}
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    )
}
