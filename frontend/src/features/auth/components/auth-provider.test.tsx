import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { act, fireEvent, render, screen } from "@testing-library/react"
import { MemoryRouter } from "react-router-dom"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { notifySessionExpired, tokenStorage } from "@/shared/api/token-storage"

const getCurrentUser = vi.fn()
const logout = vi.fn()
vi.mock("@/features/auth/api", () => ({
    authApi: { getCurrentUser, logout, loginWithGoogle: vi.fn() },
}))

const { AuthProvider } = await import("@/features/auth/components/auth-provider")
const { useAuth } = await import("@/features/auth/hooks/use-auth")

function Probe() {
    const { user, isLoading, logout: doLogout } = useAuth()
    if (isLoading) return <p>loading</p>
    return (
        <>
            <p>{user ? `user:${user.username}` : "anonymous"}</p>
            <button onClick={() => void doLogout()}>logout</button>
        </>
    )
}

let queryClient: QueryClient

function renderProvider() {
    queryClient = new QueryClient()
    // Stands in for any per-user server data cached while signed in.
    queryClient.setQueryData(["playlists"], [{ id: "p1", name: "Mine" }])
    return render(
        <QueryClientProvider client={queryClient}>
            <MemoryRouter>
                <AuthProvider>
                    <Probe />
                </AuthProvider>
            </MemoryRouter>
        </QueryClientProvider>,
    )
}

describe("AuthProvider", () => {
    beforeEach(() => {
        getCurrentUser.mockReset()
        logout.mockReset()
        tokenStorage.setTokens("access", "refresh")
        getCurrentUser.mockResolvedValue({ id: "1", username: "sam" })
    })

    it("drops the user when the session can no longer be refreshed", async () => {
        renderProvider()
        await screen.findByText("user:sam")
        act(() => notifySessionExpired())
        expect(screen.getByText("anonymous")).toBeTruthy()
        expect(queryClient.getQueryData(["playlists"])).toBeUndefined()
    })

    it("awaits the backend logout before clearing the user", async () => {
        let resolveLogout: () => void = () => {}
        logout.mockReturnValue(new Promise<void>((resolve) => (resolveLogout = resolve)))
        renderProvider()
        await screen.findByText("user:sam")

        fireEvent.click(screen.getByText("logout"))
        expect(logout).toHaveBeenCalledOnce()
        expect(screen.getByText("user:sam")).toBeTruthy()
        expect(queryClient.getQueryData(["playlists"])).toBeDefined()

        await act(async () => resolveLogout())
        expect(await screen.findByText("anonymous")).toBeTruthy()
        expect(queryClient.getQueryData(["playlists"])).toBeUndefined()
    })
})
