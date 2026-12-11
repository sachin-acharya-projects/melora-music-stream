import type { ReactNode } from "react"
import { Navigate } from "react-router-dom"

import { useAuth } from "@/features/auth"
import { FullPageSpinner } from "@/shared/ui/full-page-spinner"

export type RouteAccess = "public" | "public-only" | "protected" | "admin"

interface RouteGuardProps {
    access: RouteAccess
    children: ReactNode
}

/** The single route guard: one loading fallback for every access level. */
export function RouteGuard({ access, children }: RouteGuardProps) {
    const { isAuthenticated, isLoading, user } = useAuth()

    if (access === "public") return <>{children}</>
    if (isLoading) return <FullPageSpinner />

    if (access === "public-only") {
        return isAuthenticated ? <Navigate to='/' replace /> : <>{children}</>
    }
    if (!isAuthenticated) return <Navigate to='/login' replace />
    if (access === "admin" && user?.role !== "admin") return <Navigate to='/' replace />
    return <>{children}</>
}
