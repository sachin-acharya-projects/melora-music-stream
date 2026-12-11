import { Crown, EyeOff, type LucideIcon, Shield, Star, Youtube } from "lucide-react"

import { cn } from "@/shared/lib/cn"

const BADGES = {
    featured: {
        label: "Featured",
        icon: Star,
        tone: "bg-purple-100 text-purple-600 dark:bg-purple-950 dark:text-purple-400",
    },
    published: {
        label: "Published",
        icon: null,
        tone: "bg-green-100 text-green-600 dark:bg-green-950 dark:text-green-400",
    },
    hidden: {
        label: "Hidden",
        icon: EyeOff,
        tone: "bg-amber-100 text-amber-600 dark:bg-amber-950 dark:text-amber-400",
    },
    youtube: {
        label: "YouTube",
        icon: Youtube,
        tone: "bg-brand-100 text-primary-hover dark:bg-brand-950 dark:text-brand-400",
    },
    admin: {
        label: "Admin",
        icon: Shield,
        tone: "bg-purple-100 text-purple-600 dark:bg-purple-950 dark:text-purple-400",
    },
    user: {
        label: "User",
        icon: null,
        tone: "bg-neutral-100 text-neutral-600 dark:bg-white/10 dark:text-neutral-300",
    },
    "super-admin": {
        label: "Super Admin",
        icon: Crown,
        tone: "bg-amber-100 text-amber-600 dark:bg-amber-950 dark:text-amber-400",
    },
    self: {
        label: "You",
        icon: null,
        tone: "bg-blue-100 text-blue-600 dark:bg-blue-950 dark:text-blue-400",
    },
} satisfies Record<string, { label: string; icon: LucideIcon | null; tone: string }>

export type AdminBadgeKind = keyof typeof BADGES

export function AdminBadge({ kind }: { kind: AdminBadgeKind }) {
    const { label, icon: Icon, tone } = BADGES[kind]
    return (
        <span
            className={cn(
                "flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium",
                tone,
            )}
        >
            {Icon && <Icon className='size-3' aria-hidden />}
            {label}
        </span>
    )
}
