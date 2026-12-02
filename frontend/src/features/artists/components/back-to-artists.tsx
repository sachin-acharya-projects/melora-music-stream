import { ChevronLeft } from "lucide-react"
import { Link } from "react-router-dom"

export function BackToArtists() {
    return (
        <Link
            to='/artists'
            className='mb-6 flex w-fit cursor-pointer items-center gap-1 text-sm text-gray-500 transition-colors hover:text-red-500'
        >
            <ChevronLeft className='h-4 w-4' /> Artists
        </Link>
    )
}
