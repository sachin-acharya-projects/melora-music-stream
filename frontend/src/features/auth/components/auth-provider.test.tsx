import { act, fireEvent, render, screen, waitFor } from "@testing-library/react"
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

function renderProvider() {
    return render(
        <MemoryRouter>
            <AuthProvider>
                <Probe />
            </AuthProvider>
        </MemoryRouter>,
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
    })

    it("awaits the backend logout before clearing the user", async () => {
        let resolveLogout: () => void = () => {}
        logout.mockReturnValue(new Promise<void>((resolve) => (resolveLogout = resolve)))
        renderProvider()
        await screen.findByText("user:sam")

        fireEvent.click(screen.getByText("logout"))
        expect(logout).toHaveBeenCalledOnce()
        expect(screen.getByText("user:sam")).toBeTruthy()

        await act(async () => resolveLogout())
        await waitFor(() => expect(screen.getByText("anonymous")).toBeTruthy())
    })
})
