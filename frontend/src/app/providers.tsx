import { QueryClientProvider } from "@tanstack/react-query"
import { MotionConfig } from "framer-motion"
import { lazy, type ReactNode, Suspense } from "react"
import { BrowserRouter } from "react-router-dom"

import { createQueryClient } from "@/app/query-client"
import { AuthProvider } from "@/features/auth"

const queryClient = createQueryClient()

// Dev-only and lazy so the devtools never ship in (or bloat) the production entry.
const ReactQueryDevtools = import.meta.env.DEV
    ? lazy(() =>
          import("@tanstack/react-query-devtools").then((m) => ({ default: m.ReactQueryDevtools })),
      )
    : null

export function Providers({ children }: { children: ReactNode }) {
    return (
        <QueryClientProvider client={queryClient}>
            <MotionConfig reducedMotion='user'>
                <BrowserRouter>
                    <AuthProvider>{children}</AuthProvider>
                </BrowserRouter>
            </MotionConfig>
            {ReactQueryDevtools && (
                <Suspense fallback={null}>
                    <ReactQueryDevtools initialIsOpen={false} />
                </Suspense>
            )}
        </QueryClientProvider>
    )
}
