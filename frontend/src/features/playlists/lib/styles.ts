import { FOCUS_RING } from "@/shared/lib/focus-ring"

/** Bordered surface button used across the playlist toolbars and headers. */
export const OUTLINE_BUTTON = `flex h-10 cursor-pointer items-center gap-2 rounded-xl border bg-surface px-4 text-sm font-medium transition-all hover:border-brand-200 disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/10 dark:text-white ${FOCUS_RING}`

export const PRIMARY_BUTTON = `flex cursor-pointer items-center gap-2 rounded-lg bg-primary-hover px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-primary-active disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS_RING}`

export const GHOST_BUTTON = `cursor-pointer rounded-lg px-4 py-2 text-sm font-medium text-ink-600 transition-colors hover:bg-black/5 dark:text-ink-300 dark:hover:bg-white/5 ${FOCUS_RING}`

export const FIELD =
    "h-11 w-full rounded-lg border bg-ink-50 px-3 text-sm dark:border-white/5 dark:bg-black dark:text-white"

export const MENU_ITEM = "rounded-lg py-2 font-normal dark:text-white"
