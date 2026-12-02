import { authApi } from "@/features/auth/api"

export type OAuthCallbackResult = "ok" | "deactivated" | "missing-code" | "failed"

const DEACTIVATED_ERROR_PARAM = "account_deactivated"

// The one-time code may only be redeemed once, so concurrent callers (React
// StrictMode double effects, re-renders) share a single in-flight exchange.
const inFlight = new Map<string, Promise<OAuthCallbackResult>>()

export function completeOAuthCallback(search: string): Promise<OAuthCallbackResult> {
    const params = new URLSearchParams(search)
    if (params.get("error") === DEACTIVATED_ERROR_PARAM) {
        return Promise.resolve("deactivated")
    }
    const code = params.get("code")
    if (!code) return Promise.resolve("missing-code")

    // Strip the code from the address bar/history right away.
    window.history.replaceState(window.history.state, document.title, window.location.pathname)

    let pending = inFlight.get(code)
    if (!pending) {
        pending = authApi.exchangeCode(code).then(
            (): OAuthCallbackResult => "ok",
            (): OAuthCallbackResult => "failed",
        )
        inFlight.set(code, pending)
    }
    return pending
}
