const ACCESS_TOKEN_KEY = "melora_access_token"
const REFRESH_TOKEN_KEY = "melora_refresh_token"

export const AUTH_ERROR_STORAGE_KEY = "melora_auth_error"

export interface TokenResponse {
    access_token: string
    refresh_token: string
    token_type: string
}

type SessionExpiredListener = () => void
const sessionExpiredListeners = new Set<SessionExpiredListener>()

export const tokenStorage = {
    getAccessToken: (): string | null => localStorage.getItem(ACCESS_TOKEN_KEY),

    getRefreshToken: (): string | null => localStorage.getItem(REFRESH_TOKEN_KEY),

    setTokens: (accessToken: string, refreshToken: string): void => {
        localStorage.setItem(ACCESS_TOKEN_KEY, accessToken)
        localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken)
    },

    clearTokens: (): void => {
        localStorage.removeItem(ACCESS_TOKEN_KEY)
        localStorage.removeItem(REFRESH_TOKEN_KEY)
    },
}

// Lets the auth layer react (drop the user, show the login screen) when the
// HTTP layer gives up on the session, without shared/ depending on features/.
export function onSessionExpired(listener: SessionExpiredListener): () => void {
    sessionExpiredListeners.add(listener)
    return () => {
        sessionExpiredListeners.delete(listener)
    }
}

export function notifySessionExpired(): void {
    sessionExpiredListeners.forEach((listener) => listener())
}
