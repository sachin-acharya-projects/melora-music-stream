import type { AxiosAdapter, AxiosResponse, InternalAxiosRequestConfig } from "axios"
import { AxiosError } from "axios"
import { afterEach, describe, expect, it, vi } from "vitest"

import { http, refreshHttp } from "@/shared/api/http"
import { onSessionExpired, tokenStorage } from "@/shared/api/token-storage"

function respond(config: InternalAxiosRequestConfig, status: number, data: unknown = {}) {
    const response = { status, data, headers: {}, config, statusText: "" } as AxiosResponse
    if (status >= 400) {
        return Promise.reject(new AxiosError("failed", undefined, config, null, response))
    }
    return Promise.resolve(response)
}

const originalHttpAdapter = http.defaults.adapter
const originalRefreshAdapter = refreshHttp.defaults.adapter

afterEach(() => {
    http.defaults.adapter = originalHttpAdapter
    refreshHttp.defaults.adapter = originalRefreshAdapter
})

describe("http auth handling", () => {
    it("sends the bearer token", async () => {
        tokenStorage.setTokens("access", "refresh")
        const adapter = vi.fn<AxiosAdapter>((config) => respond(config, 200))
        http.defaults.adapter = adapter
        await http.get("/stream/abc")
        expect(adapter.mock.calls[0][0].headers.Authorization).toBe("Bearer access")
    })

    it("retries with a refreshed token after a 401", async () => {
        tokenStorage.setTokens("old", "refresh")
        http.defaults.adapter = (config) =>
            respond(config, config.headers.Authorization === "Bearer new" ? 200 : 401, { ok: 1 })
        refreshHttp.defaults.adapter = (config) =>
            respond(config, 200, { access_token: "new", refresh_token: "refresh2" })
        const { data } = await http.get<{ ok: number }>("/auth/me")
        expect(data).toEqual({ ok: 1 })
        expect(tokenStorage.getRefreshToken()).toBe("refresh2")
    })

    it("clears tokens and announces session expiry when the refresh fails", async () => {
        tokenStorage.setTokens("old", "refresh")
        http.defaults.adapter = (config) => respond(config, 401)
        refreshHttp.defaults.adapter = (config) => respond(config, 401)
        const expired = vi.fn()
        const unsubscribe = onSessionExpired(expired)

        await expect(http.get("/auth/me")).rejects.toBeInstanceOf(AxiosError)
        expect(expired).toHaveBeenCalledOnce()
        expect(tokenStorage.getAccessToken()).toBeNull()
        unsubscribe()
    })
})
