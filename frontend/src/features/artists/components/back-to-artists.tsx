import { ChevronLeft } from "lucide-react"
import { Link } from "react-router-dom"

export function BackToArtists() {
    return (
        <Link
            to='/artists'
            className='text-ink-500 hover:text-primary mb-6 flex w-fit cursor-pointer items-center gap-1 text-sm transition-colors'
        >
            <ChevronLeft className='h-4 w-4' /> Artists
        </Link>
    )
}
