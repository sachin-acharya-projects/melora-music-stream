import { useEffect } from "react"

import { useThemeStore } from "@/features/theme/store"

/** Mirrors the persisted theme onto <html class="dark">. Mounted once by the app shell. */
export function useApplyTheme(): void {
    const mode = useThemeStore((state) => state.mode)
    useEffect(() => {
        document.documentElement.classList.toggle("dark", mode === "dark")
    }, [mode])
}
