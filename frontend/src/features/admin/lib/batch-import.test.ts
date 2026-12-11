import { describe, expect, it } from "vitest"

import { parseBatchLines, summarizeBatch } from "@/features/admin/lib/batch-import"
import type { BatchImportResponse } from "@/features/admin/types"

describe("batch import helpers", () => {
    it("parses one trimmed entry per non-empty line", () => {
        expect(parseBatchLines(" Daft Punk \n\n@radiohead\n")).toEqual(["Daft Punk", "@radiohead"])
    })

    it("summarizes results and lists failures", () => {
        const response = {
            imported: 1,
            already_exists: 1,
            failed: 1,
            items: [
                { input: "a", status: "imported" },
                { input: "bad", status: "failed" },
            ],
        } as unknown as BatchImportResponse
        expect(summarizeBatch(response)).toBe("1 imported, 1 already in library, 1 failed — bad")
    })
})
