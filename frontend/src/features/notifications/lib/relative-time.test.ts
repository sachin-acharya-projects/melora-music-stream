import { describe, expect, it } from "vitest"

import { formatRelativeTime } from "@/features/notifications/lib/relative-time"

const now = new Date("2026-01-01T12:00:00Z").getTime()

describe("formatRelativeTime", () => {
    it("formats past and future offsets", () => {
        expect(formatRelativeTime("2026-01-01T11:59:30Z", now)).toBe("30s ago")
        expect(formatRelativeTime("2026-01-01T11:55:00Z", now)).toBe("5m ago")
        expect(formatRelativeTime("2025-12-30T12:00:00Z", now)).toBe("2d ago")
        expect(formatRelativeTime("2026-01-01T14:00:00Z", now)).toBe("in 2h")
    })
})
