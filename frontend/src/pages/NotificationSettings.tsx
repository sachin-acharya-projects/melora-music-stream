import { useNotificationSettings, useUpdateNotificationSettings } from "@/hooks/useNotifications"
import { useTitle } from "@/hooks/useTitle"
import { type NotificationEventSettings } from "@/types"
import { BellRing, Loader2, Mail, Smartphone } from "lucide-react"
import { toast } from "react-toastify"

const CHANNELS = [
    { key: "in_app", label: "In-app", icon: BellRing },
    { key: "email", label: "Email", icon: Mail },
    { key: "push", label: "Push", icon: Smartphone },
] as const

const EVENT_LABELS: Record<string, string> = {
    new_release: "New releases",
}

const EVENT_DESCRIPTIONS: Record<string, string> = {
    new_release: "When an artist you follow releases new music",
}

export default function NotificationSettings() {
    useTitle("Notification Settings")
    const { data: settings, isLoading } = useNotificationSettings()
    const update = useUpdateNotificationSettings()

    if (isLoading && !settings) {
        return (
            <div className='flex justify-center pt-20'>
                <Loader2 className='text-primary h-12 w-12 animate-spin' aria-hidden />
            </div>
        )
    }

    const current = (settings ?? {}) as NotificationEventSettings
    const events = Object.keys(current)

    const handleToggle = (event: string, channel: string, value: boolean) => {
        update.mutate(
            { [event]: { [channel]: value } },
            {
                onError: () => toast.error("Failed to update settings"),
            },
        )
    }

    return (
        <div className='max-w-narrow mx-auto w-full px-4 pt-4 pb-40'>
            <div className='mb-8'>
                <h1 className='text-foreground text-3xl font-bold tracking-tight'>
                    Notification <span className='text-primary'>Settings</span>
                </h1>
                <p className='text-muted-foreground mt-1 text-sm'>
                    Choose which channels you want for each type of notification
                </p>
            </div>

            <div className='flex flex-col gap-4'>
                {events.length === 0 ? (
                    <p className='text-muted-foreground py-10 text-center text-sm'>
                        No settings available.
                    </p>
                ) : (
                    events.map((event) => (
                        <div
                            key={event}
                            className='border-border bg-card rounded-xl border p-5 shadow-sm'
                        >
                            <div className='mb-4'>
                                <h2 className='text-foreground text-base font-semibold'>
                                    {EVENT_LABELS[event] ?? event}
                                </h2>
                                {EVENT_DESCRIPTIONS[event] && (
                                    <p className='text-muted-foreground mt-0.5 text-sm'>
                                        {EVENT_DESCRIPTIONS[event]}
                                    </p>
                                )}
                            </div>
                            <div className='flex flex-wrap gap-3'>
                                {CHANNELS.map(({ key, label, icon: Icon }) => {
                                    const enabled = current[event]?.[key] ?? false
                                    return (
                                        <button
                                            key={key}
                                            type='button'
                                            aria-pressed={enabled}
                                            onClick={() => handleToggle(event, key, !enabled)}
                                            className={`flex cursor-pointer items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition-all duration-[150ms] ${
                                                enabled
                                                    ? "border-primary/40 bg-primary-soft text-primary"
                                                    : "border-border text-muted-foreground hover:bg-surface-2"
                                            }`}
                                        >
                                            <Icon className='h-4 w-4' aria-hidden />
                                            {label}
                                        </button>
                                    )
                                })}
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    )
}
