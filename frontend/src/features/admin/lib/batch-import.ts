import type { BatchImportResponse } from "@/features/admin/types"

export const parseBatchLines = (text: string): string[] =>
    text
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean)

export function summarizeBatch(response: BatchImportResponse): string {
    const failed = response.items.filter((item) => item.status === "failed")
    return (
        `${response.imported} imported, ${response.already_exists} already in library, ${response.failed} failed` +
        (failed.length ? ` — ${failed.map((item) => item.input).join(", ")}` : "")
    )
}
