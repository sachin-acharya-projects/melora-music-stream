import { useQuery } from "@tanstack/react-query"

import { discoverQueries } from "@/features/discover/queries"

export function useDiscover() {
    return useQuery(discoverQueries.feed())
}
