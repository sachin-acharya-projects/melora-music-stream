import { ChannelToggle } from "@/features/notifications/components/channel-toggle"
import {
    useNotificationSettings,
    useUpdateNotificationSettings,
} from "@/features/notifications/hooks/use-notifications"
import type { NotificationEventSettings } from "@/features/notifications/types"
import { useTitle } from "@/shared/hooks/use-title"
import { Container } from "@/shared/ui/container"
import { QueryState } from "@/shared/ui/query-state"
import { BellRing, Mail, Smartphone } from "lucide-react"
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

export default function NotificationSettingsPage() {
    useTitle("Notification Settings")
    const settingsQuery = useNotificationSettings()
    const update = useUpdateNotificationSettings()

    const current = (settingsQuery.data ?? {}) as NotificationEventSettings
    const events = Object.keys(current)

    const handleToggle = (event: string, channel: string, value: boolean) => {
        update.mutate(
            { [event]: { [channel]: value } },
            { onError: () => toast.error("Failed to update settings") },
        )
    }

    return (
        <Container width='narrow'>
            <div className='mb-8'>
                <h1 className='text-3xl font-bold dark:text-white'>
                    Notification <span className='text-primary'>Settings</span>
                </h1>
                <p className='mt-1 text-sm text-fg-muted'>
                    Choose which channels you want for each type of notification
                </p>
            </div>

            <QueryState
                query={{ ...settingsQuery, isLoading: settingsQuery.isLoading && !settingsQuery.data }}
            >
                <div className='flex flex-col gap-4'>
                    {events.length === 0 ? (
                        <p className='py-10 text-center text-sm text-ink-400'>
                            No settings available.
                        </p>
                    ) : (
                        events.map((event) => (
                            <section
                                key={event}
                                aria-label={EVENT_LABELS[event] ?? event}
                                className='rounded-2xl border border-ink-200 bg-surface p-5 shadow-sm dark:border-white/10'
                            >
                                <div className='mb-4'>
                                    <h2 className='text-base font-semibold dark:text-white'>
                                        {EVENT_LABELS[event] ?? event}
                                    </h2>
                                    {EVENT_DESCRIPTIONS[event] && (
                                        <p className='mt-0.5 text-sm text-fg-muted'>
                                            {EVENT_DESCRIPTIONS[event]}
                                        </p>
                                    )}
                                </div>
                                <div className='flex flex-wrap gap-3'>
                                    {CHANNELS.map(({ key, label, icon }) => {
                                        const enabled = current[event]?.[key] ?? false
                                        return (
                                            <ChannelToggle
                                                key={key}
                                                label={label}
                                                icon={icon}
                                                enabled={enabled}
                                                onToggle={() => handleToggle(event, key, !enabled)}
                                            />
                                        )
                                    })}
                                </div>
                            </section>
                        ))
                    )}
                </div>
            </QueryState>
        </Container>
    )
}
