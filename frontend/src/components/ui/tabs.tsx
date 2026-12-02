import { cn } from "@/lib/utils"
import type { ReactNode } from "react"

export interface TabsProps {
    tabs: { value: string; label: ReactNode; disabled?: boolean }[]
    value: string
    onChange: (value: string) => void
    className?: string
    ariaLabel?: string
}

export function Tabs({ tabs, value, onChange, className, ariaLabel }: TabsProps) {
    return (
        <div
            role='tablist'
            aria-label={ariaLabel}
            className={cn(
                "border-border bg-surface-1 inline-flex flex-wrap items-center gap-1 rounded-lg border p-1",
                className,
            )}
        >
            {tabs.map((tab) => {
                const selected = tab.value === value
                return (
                    <button
                        key={tab.value}
                        type='button'
                        role='tab'
                        aria-selected={selected}
                        disabled={tab.disabled}
                        onClick={() => onChange(tab.value)}
                        className={cn(
                            "focus-visible:outline-ring cursor-pointer rounded-md px-3 py-1.5 text-sm font-medium transition-colors duration-[150ms] ease-out focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50",
                            selected
                                ? "bg-primary text-primary-foreground"
                                : "text-muted-foreground hover:bg-surface-2 hover:text-foreground",
                        )}
                    >
                        {tab.label}
                    </button>
                )
            })}
        </div>
    )
}
