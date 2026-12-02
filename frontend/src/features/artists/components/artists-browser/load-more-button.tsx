import { Loader2 } from "lucide-react"

interface LoadMoreButtonProps {
    onClick: () => void
    isLoading: boolean
}

export function LoadMoreButton({ onClick, isLoading }: LoadMoreButtonProps) {
    return (
        <div className='mt-10 flex justify-center'>
            <button
                type='button'
                onClick={onClick}
                disabled={isLoading}
                className='flex h-11 cursor-pointer items-center gap-2 rounded-xl bg-primary-hover px-6 text-sm font-semibold text-white transition-all hover:bg-primary-active disabled:cursor-wait disabled:opacity-60'
            >
                {isLoading && <Loader2 className='h-4 w-4 animate-spin' />}
                Load more artists
            </button>
        </div>
    )
}
