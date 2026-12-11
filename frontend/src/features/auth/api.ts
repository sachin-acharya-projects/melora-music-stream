import type { User } from "@/features/auth/types"
import { ENDPOINTS } from "@/shared/api/endpoints"
import { http, refreshHttp } from "@/shared/api/http"
import { type TokenResponse, tokenStorage } from "@/shared/api/token-storage"
import { API_BASE_URL } from "@/shared/config"

export const authApi = {
    loginWithGoogle: (): void => {
        window.location.href = `${API_BASE_URL}${ENDPOINTS.AUTH.LOGIN}`
    },

    // The OAuth callback hands the SPA a one-time code; trade it for tokens.
    exchangeCode: async (code: string): Promise<TokenResponse> => {
        const { data } = await refreshHttp.post<TokenResponse>(ENDPOINTS.AUTH.EXCHANGE, { code })
        tokenStorage.setTokens(data.access_token, data.refresh_token)
        return data
    },

    // Revokes every token of the user server-side, then forgets them locally
    // even if the request fails (offline, already-expired token, ...).
    logout: async (): Promise<void> => {
        try {
            if (tokenStorage.getAccessToken()) {
                await http.post(ENDPOINTS.AUTH.LOGOUT)
            }
        } catch {
            // Best effort: the local session is cleared regardless.
        } finally {
            tokenStorage.clearTokens()
        }
    },

    getCurrentUser: async (): Promise<User> => {
        const { data } = await http.get<User>(ENDPOINTS.AUTH.ME)
        return data
    },
}
