import { describe, expect, it } from "vitest"

import { artistsPageTitle, viewAllHrefFor } from "@/features/artists/lib/artists-page-config"

describe("artists page config", () => {
    it("titles the page from tab and sort", () => {
        expect(artistsPageTitle("browse", false, "follower_count", "desc")).toBe("Discover Artists")
        expect(artistsPageTitle("browse", true, "name", "asc")).toBe("Artists A–Z")
        expect(artistsPageTitle("browse", true, "follower_count", "asc")).toBe(
            "Least Followed Artists",
        )
        expect(artistsPageTitle("following", true, "plays", "desc")).toBe("Artists You Follow")
    })

    it("links featured sections to the matching sort", () => {
        expect(viewAllHrefFor("suggested")).toBe("/artists/suggested")
        expect(viewAllHrefFor("top")).toBe("/artists?sort_by=plays&order=desc")
        expect(viewAllHrefFor("unknown")).toBe("/artists?sort_by=follower_count&order=desc")
    })
})
