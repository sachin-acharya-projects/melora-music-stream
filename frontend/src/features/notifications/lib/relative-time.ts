// [divider to reach the next unit, label of that next unit]
const UNITS: [number, string][] = [
    [60, "m"],
    [60, "h"],
    [24, "d"],
    [7, "w"],
    [4.345, "mo"],
    [12, "y"],
]

/** Compact relative time, e.g. "5m ago", "in 2d". */
export function formatRelativeTime(iso: string, now: number = Date.now()): string {
    const seconds = Math.round((new Date(iso).getTime() - now) / 1000)
    let value = Math.abs(seconds)
    let unit = "s"
    for (const [divider, nextUnit] of UNITS) {
        if (value < divider) break
        value /= divider
        unit = nextUnit
    }
    const rounded = Math.round(value)
    return seconds < 0 ? `${rounded}${unit} ago` : `in ${rounded}${unit}`
}
