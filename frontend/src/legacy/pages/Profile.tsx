import Avatar from "@/legacy/components/ui/avatar/avatar"
import { useAuth } from "@/hooks/useAuth"
import { authService } from "@/services/auth.service"
import { Loader2, LogOut, Music, MonitorSmartphone } from "lucide-react"
import { useState } from "react"
import { toast } from "react-toastify"

export default function Profile() {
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
                <Loader2 className='h-8 w-8 animate-spin text-red-500' />
            </div>
        )
    }

    if (!user) {
        return null
    }

    return (
        <div className='mx-auto max-w-2xl space-y-6 p-6'>
            <h1 className='text-2xl font-bold text-neutral-900 dark:text-white'>Profile</h1>

            <div className='rounded-xl border border-neutral-200 bg-white p-6 shadow-sm dark:border-neutral-800 dark:bg-neutral-900'>
                <div className='flex items-start gap-6'>
                    <Avatar
                        src={user.avatar_url}
                        name={user.display_name || user.username}
                        size={80}
                    />

                    <div className='flex-1 space-y-4'>
                        <div>
                            <h2 className='text-xl font-semibold text-neutral-900 dark:text-white'>
                                {user.display_name || user.username}
                            </h2>
                            <p className='text-neutral-500 dark:text-neutral-400'>
                                @{user.username}
                            </p>
                        </div>

                        {user.bio && (
                            <p className='text-neutral-600 dark:text-neutral-300'>{user.bio}</p>
                        )}

                        <div className='flex flex-wrap gap-2'>
                            <span className='inline-flex items-center gap-1 rounded-full bg-neutral-100 px-3 py-1 text-sm text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300'>
                                <Music className='h-4 w-4' />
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

                <div className='mt-6 border-t border-neutral-200 pt-6 dark:border-neutral-800'>
                    <div className='grid grid-cols-2 gap-4 text-sm'>
                        <div>
                            <p className='text-neutral-500 dark:text-neutral-400'>Email</p>
                            <p className='font-medium text-neutral-900 dark:text-white'>
                                {user.email}
                            </p>
                        </div>
                        <div>
                            <p className='text-neutral-500 dark:text-neutral-400'>Member since</p>
                            <p className='font-medium text-neutral-900 dark:text-white'>
                                {new Date(user.created_at).toLocaleDateString()}
                            </p>
                        </div>
                    </div>
                </div>

                <div className='mt-6 border-t border-neutral-200 pt-6 dark:border-neutral-800'>
                    <div className='flex items-center justify-between gap-4'>
                        <div className='flex items-start gap-3'>
                            <MonitorSmartphone className='mt-0.5 h-4 w-4 shrink-0 text-neutral-500 dark:text-neutral-400' />
                            <div>
                                <p className='text-sm font-medium text-neutral-900 dark:text-white'>
                                    Use legacy interface
                                </p>
                                <p className='text-xs text-neutral-500 dark:text-neutral-400'>
                                    Toggle to switch between legacy and the new UI.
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
                            className={`relative h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-500 disabled:cursor-not-allowed disabled:opacity-50 ${
                                legacyUi ? "bg-red-500" : "bg-neutral-300 dark:bg-neutral-600"
                            }`}
                        >
                            <span
                                className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                                    legacyUi ? "translate-x-5" : "translate-x-0"
                                }`}
                            />
                        </button>
                    </div>
                </div>

                <div className='mt-6 border-t border-neutral-200 pt-6 dark:border-neutral-800'>
                    <button
                        onClick={logout}
                        className='flex items-center gap-2 rounded-lg border border-red-200 px-4 py-2 text-red-600 transition-colors hover:bg-red-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-900/20'
                    >
                        <LogOut className='h-4 w-4' />
                        Sign out
                    </button>
                </div>
            </div>
        </div>
    )
}
