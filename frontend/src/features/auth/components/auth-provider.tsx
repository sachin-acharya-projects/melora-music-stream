import { authApi } from "@/features/auth/api"
import { AuthContext } from "@/features/auth/auth-context"
import type { AuthContextValue, User } from "@/features/auth/types"
import { usePlayerStore } from "@/features/player/store"
import { onSessionExpired, tokenStorage } from "@/shared/api/token-storage"
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react"
import { useNavigate } from "react-router-dom"
import { toast } from "react-toastify"

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(null)
    const [isLoading, setIsLoading] = useState(() => tokenStorage.getAccessToken() !== null)
    const navigate = useNavigate()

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
    useEffect(
        () =>
            onSessionExpired(() => {
                usePlayerStore.getState().reset()
                setUser(null)
            }),
        [],
    )

    const login = useCallback(() => {
        authApi.loginWithGoogle()
    }, [])

    const logout = useCallback(async () => {
        await authApi.logout()
        usePlayerStore.getState().reset()
        setUser(null)
        navigate("/")
        toast.info("Logged out")
    }, [navigate])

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
