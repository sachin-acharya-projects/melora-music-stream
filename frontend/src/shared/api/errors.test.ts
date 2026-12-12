import { describe, expect, it } from "vitest"

import { getApiErrorDetail } from "@/shared/api/errors"

describe("getApiErrorDetail", () => {
    it("reads the backend detail message", () => {
        expect(getApiErrorDetail({ response: { data: { detail: "Name taken" } } })).toBe(
            "Name taken",
        )
    })

    it("returns undefined for anything else", () => {
        expect(getApiErrorDetail(new Error("network"))).toBeUndefined()
        expect(
            getApiErrorDetail({ response: { data: { detail: [{ msg: "x" }] } } }),
        ).toBeUndefined()
        expect(getApiErrorDetail(null)).toBeUndefined()
    })
})
