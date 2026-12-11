import { useQueryClient } from "@tanstack/react-query"
import { type ReactNode, useCallback, useEffect, useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import { toast } from "react-toastify"

import { authApi } from "@/features/auth/api"
import { AuthContext } from "@/features/auth/auth-context"
import type { AuthContextValue, User } from "@/features/auth/types"
import { usePlayerStore } from "@/features/player"
import { onSessionExpired, tokenStorage } from "@/shared/api/token-storage"

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(null)
    const [isLoading, setIsLoading] = useState(() => tokenStorage.getAccessToken() !== null)
    const navigate = useNavigate()
    const queryClient = useQueryClient()

    // Drop everything tied to the signed-in user: the player queue and every
    // cached server response (playlists, history, ...), so the next person on
    // this device never sees the previous user's data.
    const clearSession = useCallback(() => {
        usePlayerStore.getState().reset()
        queryClient.clear()
        setUser(null)
    }, [queryClient])

    const refreshUser = useCallback(async () => {
        try {
            setUser(await authApi.getCurrentUser())
        } catch {
            setUser(null)
        }
    }, [])

    useEffect(() => {
        if (!tokenStorage.getAccessToken()) return
        let cancelled = false
        authApi
            .getCurrentUser()
            .then(
                (current) => !cancelled && setUser(current),
                () => !cancelled && setUser(null),
            )
            .finally(() => !cancelled && setIsLoading(false))
        return () => {
            cancelled = true
        }
    }, [])

    // The HTTP layer could not refresh the session: drop into logged-out state.
    useEffect(() => onSessionExpired(clearSession), [clearSession])

    const login = useCallback(() => {
        authApi.loginWithGoogle()
    }, [])

    const logout = useCallback(async () => {
        await authApi.logout()
        clearSession()
        void navigate("/")
        toast.info("Logged out")
    }, [clearSession, navigate])

    const value = useMemo<AuthContextValue>(
        () => ({
            user,
            isLoading,
            isAuthenticated: user !== null,
            login,
            logout,
            refreshUser,
        }),
        [user, isLoading, login, logout, refreshUser],
    )

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
