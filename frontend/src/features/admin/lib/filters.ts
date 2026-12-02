import type { AdminTab } from "@/features/admin/components/common/admin-segmented-tabs"

export type PublishedFilter = "all" | "published" | "hidden"

export const PUBLISHED_TABS: AdminTab<PublishedFilter>[] = [
    { value: "all", label: "All" },
    { value: "published", label: "Published" },
    { value: "hidden", label: "Hidden" },
]

export const publishedParam = (filter: PublishedFilter): boolean | undefined =>
    filter === "all" ? undefined : filter === "published"
