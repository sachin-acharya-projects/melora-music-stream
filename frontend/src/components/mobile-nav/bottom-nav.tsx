import { cn } from "@/lib/utils"
import type { ComponentType, SVGProps } from "react"
import { Link, useLocation } from "react-router-dom"

export interface BottomNavTab {
    to: string
    end?: boolean
    label: string
    icon: ComponentType<SVGProps<SVGSVGElement>>
}

interface BottomNavProps {
    tabs: readonly BottomNavTab[]
    /** Skip rendering on these path prefixes */
    hideOn?: string[]
}

export default function BottomNav({ tabs, hideOn = [] }: BottomNavProps) {
    const location = useLocation()

    if (hideOn.some((prefix) => location.pathname.startsWith(prefix))) return null

    return (
        <nav className='pb-safe z-nav border-border bg-background/95 fixed inset-x-0 bottom-0 border-t backdrop-blur-md md:hidden'>
            <div className='flex items-stretch justify-around'>
                {tabs.map((tab) => {
                    const active = tab.end
                        ? location.pathname === tab.to
                        : location.pathname.startsWith(tab.to)
                    const Icon = tab.icon
                    return (
                        <Link
                            key={tab.to}
                            to={tab.to}
                            aria-label={tab.label}
                            aria-current={active ? "page" : undefined}
                            className='flex flex-1 cursor-pointer flex-col items-center gap-1 py-2'
                        >
                            <span
                                className={cn(
                                    "flex h-8 w-14 items-center justify-center rounded-full transition-colors duration-[150ms]",
                                    active
                                        ? "bg-primary text-primary-foreground"
                                        : "text-muted-foreground",
                                )}
                            >
                                <Icon className='h-5 w-5' aria-hidden />
                            </span>
                            <span
                                className={cn(
                                    "text-[10px] font-medium",
                                    active ? "text-primary" : "text-muted-foreground",
                                )}
                            >
                                {tab.label}
                            </span>
                        </Link>
                    )
                })}
            </div>
        </nav>
    )
}
