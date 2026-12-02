import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { History, RefreshCw, Search } from "lucide-react"
import { useState } from "react"

interface SearchFormProps {
    value: string
    onValueChange: (q: string) => void
    onSearch: (q: string) => void
    isLoading?: boolean
    isRefreshing?: boolean
    cached?: boolean
    onRefresh?: () => void
    suggestions?: string[]
    recentSearches?: string[]
}

export default function SearchForm({
    value,
    onValueChange,
    onSearch,
    isLoading,
    isRefreshing,
    cached,
    onRefresh,
    suggestions,
    recentSearches,
}: SearchFormProps) {
    const [focused, setFocused] = useState(false)

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        if (value.trim()) {
            onSearch(value)
        }
        setFocused(false)
    }

    const showSuggestions = focused && !!value.trim() && (suggestions?.length ?? 0) > 0
    const showRecent = !value.trim() && !showSuggestions && (recentSearches?.length ?? 0) > 0

    return (
        <form className='flex flex-col gap-3' onSubmit={handleSubmit} role='search'>
            <div className='flex gap-2'>
                <div className='w-full md:w-140'>
                    <div className='relative'>
                        <Input
                            type='search'
                            aria-label='Search music'
                            placeholder='Search music, artists, albums...'
                            value={value}
                            onChange={(e) => onValueChange(e.target.value)}
                            onFocus={() => setFocused(true)}
                            onBlur={() => setTimeout(() => setFocused(false), 150)}
                            className='h-12 pr-10'
                        />
                        <Search
                            className='text-muted-foreground pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2'
                            aria-hidden
                        />
                        {showSuggestions && (
                            <ul className='bg-popover border-border absolute top-full right-0 left-0 z-20 mt-1 overflow-hidden rounded-md border shadow-lg'>
                                {suggestions!.map((suggestion) => (
                                    <li key={suggestion}>
                                        <button
                                            type='button'
                                            onMouseDown={(e) => {
                                                e.preventDefault()
                                                onValueChange(suggestion)
                                                onSearch(suggestion)
                                            }}
                                            className='text-popover-foreground hover:bg-accent flex w-full cursor-pointer items-center gap-2 px-4 py-2.5 text-left text-sm transition-colors duration-[150ms]'
                                        >
                                            <Search
                                                className='text-muted-foreground h-4 w-4 shrink-0'
                                                aria-hidden
                                            />
                                            <span className='truncate'>{suggestion}</span>
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}
                        {showRecent && (
                            <div className='mt-2 flex flex-wrap gap-2'>
                                {recentSearches!.map((q) => (
                                    <button
                                        key={q}
                                        type='button'
                                        onClick={() => onSearch(q)}
                                        className='bg-surface-1 text-foreground hover:bg-surface-2 border-border flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition-colors duration-[150ms]'
                                    >
                                        <History
                                            className='text-muted-foreground h-3.5 w-3.5'
                                            aria-hidden
                                        />
                                        <span className='max-w-48 truncate'>{q}</span>
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
                <Button
                    type='submit'
                    size='icon'
                    loading={isLoading}
                    aria-label='Search'
                    className='h-12 w-12 shrink-0'
                >
                    <Search className='h-5 w-5' aria-hidden />
                </Button>
                {cached && onRefresh && (
                    <Button
                        type='button'
                        variant='secondary'
                        size='icon'
                        onClick={onRefresh}
                        disabled={isRefreshing}
                        aria-label='Refresh results'
                        className='h-12 w-12 shrink-0'
                    >
                        <RefreshCw
                            className={isRefreshing ? "h-5 w-5 animate-spin" : "h-5 w-5"}
                            aria-hidden
                        />
                    </Button>
                )}
            </div>
        </form>
    )
}
