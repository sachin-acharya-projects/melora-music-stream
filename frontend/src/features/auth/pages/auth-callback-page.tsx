import { useEffect, useRef } from "react"
import { useNavigate } from "react-router-dom"
import { toast } from "react-toastify"

import { useAuth } from "@/features/auth/hooks/use-auth"
import { completeOAuthCallback } from "@/features/auth/lib/complete-oauth-callback"
import { MESSAGES } from "@/shared/lib/messages"
import { Spinner } from "@/shared/ui/spinner"

export default function AuthCallbackPage() {
    const { refreshUser } = useAuth()
    const navigate = useNavigate()
    const search = useRef(window.location.search)

    useEffect(() => {
        let cancelled = false
        void completeOAuthCallback(search.current).then(async (result) => {
            if (cancelled) return
            if (result === "deactivated") {
                toast.error(MESSAGES.ACCOUNT_DEACTIVATED)
                void navigate("/login", { replace: true })
                return
            }
            if (result !== "ok") {
                if (result === "failed") toast.error("Sign in failed. Please try again.")
                void navigate("/login", { replace: true })
                return
            }
            await refreshUser()
            if (cancelled) return
            toast.success("Logged in successfully!")
            void navigate("/", { replace: true })
        })
        return () => {
            cancelled = true
        }
    }, [navigate, refreshUser])

    return (
        <div className='flex min-h-screen items-center justify-center'>
            <div className='flex flex-col items-center gap-4'>
                <Spinner size='lg' />
                <p className='text-neutral-500 dark:text-neutral-400'>Completing sign in...</p>
            </div>
        </div>
    )
}
