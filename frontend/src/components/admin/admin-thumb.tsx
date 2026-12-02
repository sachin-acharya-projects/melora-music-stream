import { Music2, Mic2 } from "lucide-react"
import { useState } from "react"

interface AdminThumbProps {
    src: string | null | undefined
    alt: string
    variant?: "square" | "song"
    className?: string
}

export default function AdminThumb({
    src,
    alt,
    variant = "square",
    className = "",
}: AdminThumbProps) {
    const [failed, setFailed] = useState(false)
    const showPlaceholder = !src || failed

    if (showPlaceholder) {
        const Icon = variant === "song" ? Music2 : Mic2
        return (
            <div
                className={`bg-primary-soft flex shrink-0 items-center justify-center ${className}`}
            >
                <Icon className='text-primary h-1/3 w-1/3' aria-hidden />
            </div>
        )
    }

    return (
        <img
            src={src}
            alt={alt}
            loading='lazy'
            decoding='async'
            referrerPolicy='no-referrer'
            onError={() => setFailed(true)}
            className={`shrink-0 object-cover ${className}`}
        />
    )
}
