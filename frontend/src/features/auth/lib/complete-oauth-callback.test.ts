import { beforeEach, describe, expect, it, vi } from "vitest"

const exchangeCode = vi.fn()
vi.mock("@/features/auth/api", () => ({ authApi: { exchangeCode } }))

const { completeOAuthCallback } = await import("@/features/auth/lib/complete-oauth-callback")

describe("completeOAuthCallback", () => {
    beforeEach(() => {
        exchangeCode.mockReset()
        window.history.replaceState(null, "", "/auth/callback?code=one-time")
    })

    it("exchanges the one-time code once and strips it from the URL", async () => {
        exchangeCode.mockResolvedValue({ access_token: "a", refresh_token: "r" })
        const [first, second] = await Promise.all([
            completeOAuthCallback("?code=abc"),
            completeOAuthCallback("?code=abc"),
        ])
        expect(first).toBe("ok")
        expect(second).toBe("ok")
        expect(exchangeCode).toHaveBeenCalledTimes(1)
        expect(exchangeCode).toHaveBeenCalledWith("abc")
        expect(window.location.search).toBe("")
    })

    it("never reads tokens from the URL", async () => {
        const result = await completeOAuthCallback("?access_token=a&refresh_token=b")
        expect(result).toBe("missing-code")
        expect(localStorage.getItem("melora_access_token")).toBeNull()
    })

    it("reports a failed exchange", async () => {
        exchangeCode.mockRejectedValue(new Error("expired"))
        expect(await completeOAuthCallback("?code=bad")).toBe("failed")
    })

    it("reports a deactivated account", async () => {
        expect(await completeOAuthCallback("?error=account_deactivated")).toBe("deactivated")
        expect(exchangeCode).not.toHaveBeenCalled()
    })
})
