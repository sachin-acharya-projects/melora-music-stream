import { useId } from "react"

const FIELD =
    "rounded-xl border border-ink-200 bg-surface text-sm shadow-sm focus:border-primary focus:outline-none dark:border-white/10 dark:text-white"

interface AdminFieldProps {
    label: string
    value: string
    onChange: (value: string) => void
    placeholder?: string
    multiline?: boolean
    rows?: number
    /** Visually hide the label (it stays the accessible name). */
    hideLabel?: boolean
}

export function AdminField({
    label,
    value,
    onChange,
    placeholder,
    multiline = false,
    rows = 4,
    hideLabel = false,
}: AdminFieldProps) {
    const id = useId()
    return (
        <div className='flex flex-col gap-1.5 text-sm'>
            <label
                htmlFor={id}
                className={hideLabel ? "sr-only" : "font-medium text-ink-700 dark:text-ink-300"}
            >
                {label}
            </label>
            {multiline ? (
                <textarea
                    id={id}
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    rows={rows}
                    placeholder={placeholder}
                    className={`${FIELD} resize-none p-3`}
                />
            ) : (
                <input
                    id={id}
                    type='text'
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    placeholder={placeholder}
                    className={`${FIELD} h-11 px-3`}
                />
            )}
        </div>
    )
}
