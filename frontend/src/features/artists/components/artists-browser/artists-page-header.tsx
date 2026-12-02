import type { ArtistSortField } from "@/features/artists/api"
import type { ArtistsPageController } from "@/features/artists/hooks/use-artists-page"
import {
    ARTIST_SORT_OPTIONS,
    ARTISTS_TABS,
    TAB_LABELS,
    type SortOrder,
} from "@/features/artists/lib/artists-page-config"
import { cn } from "@/shared/lib/cn"
import { SortSelect } from "@/shared/ui/sort-select"
import { AnimatePresence, motion } from "framer-motion"
import { LayoutGrid, List, Search } from "lucide-react"

const LAYOUT_TRANSITION = { layout: { duration: 0.2, ease: "easeOut" } } as const

export function ArtistsPageHeader({ page }: { page: ArtistsPageController }) {
    const { tab, hasActiveSort, sortBy, order, setTab, setSort, toggleViewAll } = page.url

    return (
        <div className='mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between'>
            <div className='flex items-center gap-3'>
                <span aria-hidden='true' className='bg-primary h-9 w-1 shrink-0 rounded-full' />
                <div>
                    <h1 className='text-3xl font-bold tracking-tight dark:text-white'>
                        {TAB_LABELS[tab].title} <span className='text-primary'>Artists</span>
                    </h1>
                    <p className='text-fg-muted mt-1 text-sm'>{TAB_LABELS[tab].subtitle}</p>
                </div>
            </div>
            <div className='flex w-full flex-nowrap items-center justify-end gap-2 lg:w-auto'>
                <motion.div
                    layout
                    transition={LAYOUT_TRANSITION}
                    role='tablist'
                    aria-label='Artist views'
                    className='border-ink-200 bg-surface flex items-center gap-1 rounded-xl border p-1 dark:border-white/10'
                >
                    {ARTISTS_TABS.map((t) => (
                        <button
                            key={t}
                            type='button'
                            role='tab'
                            aria-selected={tab === t}
                            onClick={() => setTab(t)}
                            className={cn(
                                "cursor-pointer rounded-lg px-4 py-2 text-sm font-medium transition-all",
                                tab === t
                                    ? "bg-primary-hover text-white"
                                    : "text-ink-600 hover:text-primary dark:text-ink-300",
                            )}
                        >
                            {TAB_LABELS[t].tab}
                        </button>
                    ))}
                </motion.div>
                <motion.div
                    layout
                    transition={LAYOUT_TRANSITION}
                    className='relative w-56 shrink-0'
                >
                    <Search className='text-ink-400 absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2' />
                    <input
                        type='text'
                        aria-label='Search artists'
                        value={page.query}
                        onChange={(e) => page.setQuery(e.target.value)}
                        placeholder={
                            tab === "youtube" ? "Search YouTube artists..." : "Search artists..."
                        }
                        className='bg-surface focus:border-primary h-11 w-full rounded-xl border pr-4 pl-10 text-sm shadow-sm transition-all focus:outline-none dark:border-white/10 dark:text-white'
                    />
                </motion.div>
                <motion.div
                    layout
                    transition={LAYOUT_TRANSITION}
                    aria-hidden={tab !== "browse"}
                    className={cn(
                        "flex items-center gap-3 overflow-hidden whitespace-nowrap transition-all duration-300 ease-in-out",
                        tab === "browse"
                            ? "max-w-[320px] opacity-100"
                            : "pointer-events-none invisible -ml-3 max-w-0 opacity-0",
                    )}
                >
                    <motion.button
                        type='button'
                        onClick={toggleViewAll}
                        layout
                        transition={LAYOUT_TRANSITION}
                        className='bg-surface hover:border-brand-200 flex h-11 cursor-pointer items-center gap-2 rounded-xl border px-3 text-sm font-medium shadow-sm transition-colors dark:border-white/10 dark:text-white'
                    >
                        <AnimatePresence mode='popLayout' initial={false}>
                            <motion.span
                                key={hasActiveSort ? "featured" : "view-all"}
                                className='flex items-center gap-2'
                                initial={{ opacity: 0, x: hasActiveSort ? -8 : 8 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: hasActiveSort ? 8 : -8 }}
                                transition={{ duration: 0.15 }}
                            >
                                {hasActiveSort ? (
                                    <LayoutGrid className='text-primary h-4 w-4' />
                                ) : (
                                    <List className='text-primary h-4 w-4' />
                                )}
                                {hasActiveSort ? "Featured" : "View All Artists"}
                            </motion.span>
                        </AnimatePresence>
                    </motion.button>
                    <SortSelect
                        value={`${sortBy}:${order}`}
                        onChange={(value) => {
                            const [nextSortBy, nextOrder] = value.split(":") as [
                                ArtistSortField,
                                SortOrder,
                            ]
                            setSort(nextSortBy, nextOrder)
                        }}
                        options={ARTIST_SORT_OPTIONS}
                    />
                </motion.div>
            </div>
        </div>
    )
}
