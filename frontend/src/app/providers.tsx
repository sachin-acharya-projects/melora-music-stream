import { AuthProvider } from "@/features/auth"
import { createQueryClient } from "@/app/query-client"
import { QueryClientProvider } from "@tanstack/react-query"
import { ReactQueryDevtools } from "@tanstack/react-query-devtools"
import { MotionConfig } from "framer-motion"
import type { ReactNode } from "react"
import { BrowserRouter } from "react-router-dom"

const queryClient = createQueryClient()

export function Providers({ children }: { children: ReactNode }) {
    return (
        <QueryClientProvider client={queryClient}>
            <MotionConfig reducedMotion='user'>
                <BrowserRouter>
                    <AuthProvider>{children}</AuthProvider>
                </BrowserRouter>
            </MotionConfig>
            {import.meta.env.DEV && <ReactQueryDevtools initialIsOpen={false} />}
        </QueryClientProvider>
    )
}
