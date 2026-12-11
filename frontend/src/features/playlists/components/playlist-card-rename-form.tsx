import { Check, X } from "lucide-react"
import { type FormEvent, useState } from "react"

interface PlaylistCardRenameFormProps {
    initialName: string
    onSubmit: (name: string) => void
    onCancel: () => void
}

export function PlaylistCardRenameForm({
    initialName,
    onSubmit,
    onCancel,
}: PlaylistCardRenameFormProps) {
    const [name, setName] = useState(initialName)
    const handleSubmit = (e: FormEvent) => {
        e.preventDefault()
        onSubmit(name)
    }
    return (
        <form onSubmit={handleSubmit} className='relative z-10 flex items-center gap-1'>
            <input
                type='text'
                aria-label='Playlist name'
                value={name}
                onChange={(e) => setName(e.target.value)}
                className='w-full rounded-sm border px-2 py-1 text-sm dark:border-white/10 dark:bg-black dark:text-white'
            />
            <button
                type='submit'
                aria-label='Save name'
                className='cursor-pointer text-emerald-500'
            >
                <Check className='size-4' />
            </button>
            <button
                type='button'
                aria-label='Cancel rename'
                onClick={onCancel}
                className='text-primary cursor-pointer'
            >
                <X className='size-4' />
            </button>
        </form>
    )
}
