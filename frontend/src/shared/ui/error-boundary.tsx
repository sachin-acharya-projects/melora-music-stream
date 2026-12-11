import { Component, type ErrorInfo, type ReactNode } from "react"

import { ErrorState } from "@/shared/ui/error-state"

const CHUNK_RELOAD_KEY = "melora:chunk-reload-at"
/** Don't auto-reload again within this window, so a persistent failure can't loop. */
const CHUNK_RELOAD_COOLDOWN_MS = 30_000

/**
 * A lazily imported route chunk failed to load. This is typical right after a
 * deploy, when the hashed file the open tab expects no longer exists.
 */
export function isChunkLoadError(error: unknown): boolean {
    if (!(error instanceof Error)) return false
    return (
        error.name === "ChunkLoadError" ||
        /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module/i.test(
            error.message,
        )
    )
}

function reloadedRecently(): boolean {
    try {
        const at = Number(sessionStorage.getItem(CHUNK_RELOAD_KEY) ?? 0)
        return Date.now() - at < CHUNK_RELOAD_COOLDOWN_MS
    } catch {
        return true // storage unavailable: never auto-reload (can't guard the loop)
    }
}

function markReloaded(): void {
    try {
        sessionStorage.setItem(CHUNK_RELOAD_KEY, String(Date.now()))
    } catch {
        // ignore: reloadedRecently() treats unavailable storage as "recent"
    }
}

interface ErrorBoundaryProps {
    children: ReactNode
    /** When this value changes (e.g. the route path), a caught error is cleared. */
    resetKey?: unknown
    /** Injectable for tests; defaults to a full page reload. */
    reload?: () => void
}

interface ErrorBoundaryState {
    error: Error | null
}

/**
 * Catches render errors below it and shows a recoverable error panel instead
 * of unmounting the whole app. A failed chunk load reloads the page once to
 * pick up the new build.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
    state: ErrorBoundaryState = { error: null }

    static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
        return { error: error instanceof Error ? error : new Error(String(error)) }
    }

    componentDidCatch(error: Error, info: ErrorInfo): void {
        console.error("Render error caught by ErrorBoundary", error, info.componentStack)
        if (isChunkLoadError(error) && !reloadedRecently()) {
            markReloaded()
            this.reload()
        }
    }

    componentDidUpdate(prevProps: ErrorBoundaryProps): void {
        if (this.state.error && prevProps.resetKey !== this.props.resetKey) {
            this.setState({ error: null })
        }
    }

    private reload = (): void => {
        if (this.props.reload) this.props.reload()
        else window.location.reload()
    }

    private retry = (): void => {
        if (this.state.error && isChunkLoadError(this.state.error)) this.reload()
        else this.setState({ error: null })
    }

    render(): ReactNode {
        if (!this.state.error) return this.props.children
        const chunk = isChunkLoadError(this.state.error)
        return (
            <ErrorState
                title={chunk ? "A new version is available" : "Something went wrong"}
                description={
                    chunk
                        ? "This page was updated since you opened the app. Reload to continue."
                        : "This part of the app hit an unexpected error. Try again, or go to another page."
                }
                onRetry={this.retry}
            />
        )
    }
}
