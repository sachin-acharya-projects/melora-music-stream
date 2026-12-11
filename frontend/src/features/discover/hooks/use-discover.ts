import { useQuery } from "@tanstack/react-query"

import { discoverService } from "@/features/discover/api"

export function useDiscover() {
    return useQuery({
        queryKey: ["discover", "feed"],
        queryFn: () => discoverService.getFeed(),
        staleTime: 30 * 60 * 1000,
    })
}
