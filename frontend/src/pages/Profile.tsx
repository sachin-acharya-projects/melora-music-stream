import Avatar from "@/components/ui/avatar/avatar"
import { useAuth } from "@/hooks/useAuth"
import { useTitle } from "@/hooks/useTitle"
import { authService } from "@/services/auth.service"
import { Loader2, LogOut, Music, MonitorSmartphone } from "lucide-react"
import { useState } from "react"
import { toast } from "react-toastify"

export default function Profile() {
    useTitle("Profile")
    const { user, isLoading, logout, refreshUser } = useAuth()
    const [savingUi, setSavingUi] = useState(false)
    const legacyUi = user?.privacy_settings?.legacy_ui === true

    const toggleLegacyUi = async () => {
        if (!user || savingUi) return
        setSavingUi(true)
        try {
            const next = !legacyUi
            await authService.updateMe({
                privacy_settings: {
                    ...user.privacy_settings,
                    legacy_ui: next,
                },
            })
            await refreshUser()
            toast.success(next ? "Legacy UI enabled" : "New UI enabled")
        } catch {
            toast.error("Failed to update UI preference")
        } finally {
            setSavingUi(false)
        }
    }

    if (isLoading) {
        return (
            <div className='flex min-h-[60vh] items-center justify-center'>
                <Loader2 className='text-primary h-8 w-8 animate-spin' aria-hidden />
            </div>
        )
    }

    if (!user) {
        return null
    }

    return (
        <div className='max-w-narrow mx-auto space-y-6 px-4 pt-4 pb-40'>
            <h1 className='text-foreground text-2xl font-bold'>Profile</h1>

            <div className='border-border bg-card rounded-xl border p-6 shadow-sm'>
                <div className='flex items-start gap-6'>
                    <Avatar
                        src={user.avatar_url}
                        name={user.display_name || user.username}
                        size={80}
                    />

                    <div className='flex-1 space-y-4'>
                        <div>
                            <h2 className='text-foreground text-xl font-semibold'>
                                {user.display_name || user.username}
                            </h2>
                            <p className='text-muted-foreground'>@{user.username}</p>
                        </div>

                        {user.bio && <p className='text-muted-foreground'>{user.bio}</p>}

                        <div className='flex flex-wrap gap-2'>
                            <span className='bg-surface-2 text-muted-foreground inline-flex items-center gap-1 rounded-full px-3 py-1 text-sm'>
                                <Music className='h-4 w-4' aria-hidden />
                                {user.role}
                            </span>
                            {user.oauth_provider && (
                                <span className='inline-flex items-center gap-1 rounded-full bg-blue-100 px-3 py-1 text-sm text-blue-600 dark:bg-blue-900/30 dark:text-blue-400'>
                                    {user.oauth_provider}
                                </span>
                            )}
                        </div>
                    </div>
                </div>

                <div className='border-border mt-6 border-t pt-6'>
                    <div className='grid grid-cols-2 gap-4 text-sm'>
                        <div>
                            <p className='text-muted-foreground'>Email</p>
                            <p className='text-foreground font-medium'>{user.email}</p>
                        </div>
                        <div>
                            <p className='text-muted-foreground'>Member since</p>
                            <p className='text-foreground font-medium'>
                                {new Date(user.created_at).toLocaleDateString()}
                            </p>
                        </div>
                    </div>
                </div>

                <div className='border-border mt-6 border-t pt-6'>
                    <div className='flex items-center justify-between gap-4'>
                        <div className='flex items-start gap-3'>
                            <MonitorSmartphone className='text-muted-foreground mt-0.5 h-4 w-4 shrink-0' />
                            <div>
                                <p className='text-foreground text-sm font-medium'>
                                    Use legacy interface
                                </p>
                                <p className='text-muted-foreground text-xs'>
                                    Switch back to the previous UI. Off = new UI (default).
                                </p>
                            </div>
                        </div>
                        <button
                            type='button'
                            role='switch'
                            aria-checked={legacyUi}
                            aria-label='Use legacy interface'
                            disabled={savingUi}
                            onClick={toggleLegacyUi}
                            className={`focus-visible:outline-ring relative h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors duration-[150ms] focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${
                                legacyUi ? "bg-primary" : "bg-muted"
                            }`}
                        >
                            <span
                                className={`bg-foreground absolute top-0.5 left-0.5 h-5 w-5 rounded-full shadow transition-transform duration-[150ms] ${
                                    legacyUi ? "translate-x-5" : "translate-x-0"
                                }`}
                            />
                        </button>
                    </div>
                </div>

                <div className='border-border mt-6 border-t pt-6'>
                    <button
                        type='button'
                        onClick={logout}
                        className='border-destructive text-destructive hover:bg-destructive/10 flex cursor-pointer items-center gap-2 rounded-md border px-4 py-2 text-sm font-medium transition-colors duration-[150ms]'
                    >
                        <LogOut className='h-4 w-4' aria-hidden />
                        Sign out
                    </button>
                </div>
            </div>
        </div>
    )
}
