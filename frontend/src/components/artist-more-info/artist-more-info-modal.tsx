import { type ArtistMoreInfo } from "@/types"
import { BadgeCheck, ExternalLink, Globe, X } from "lucide-react"
import { useEffect } from "react"

interface ArtistMoreInfoModalProps {
    artistName: string
    info: ArtistMoreInfo
    onClose: () => void
}

function Stat({ label, value }: { label: string; value: string }) {
    return (
        <div className='bg-surface-2 rounded-lg px-3 py-2'>
            <p className='text-muted-foreground text-xs'>{label}</p>
            <p className='text-foreground mt-0.5 truncate text-sm font-semibold'>{value}</p>
        </div>
    )
}

export function ArtistMoreInfoModal({ artistName, info, onClose }: ArtistMoreInfoModalProps) {
    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") onClose()
        }
        document.addEventListener("keydown", onKeyDown)
        return () => document.removeEventListener("keydown", onKeyDown)
    }, [onClose])

    const stats: { label: string; value: string }[] = []
    if (info.subscribers != null)
        stats.push({ label: "Subscribers", value: info.subscribers.toLocaleString() })
    if (info.view_count != null)
        stats.push({ label: "Total views", value: info.view_count.toLocaleString() })
    if (info.video_count != null)
        stats.push({ label: "Videos", value: info.video_count.toLocaleString() })
    if (info.country) stats.push({ label: "Country", value: info.country })

    return (
        <div
            className='z-modal fixed inset-0 flex items-center justify-center bg-black/50 p-4'
            onClick={onClose}
        >
            <div
                role='dialog'
                aria-modal='true'
                aria-label={`More info about ${artistName}`}
                className='border-border bg-popover max-h-[80vh] w-full max-w-lg overflow-y-auto rounded-xl border p-6 shadow-2xl'
                onClick={(e) => e.stopPropagation()}
            >
                <div className='mb-4 flex items-center justify-between'>
                    <div className='flex items-center gap-2'>
                        <h3 className='text-foreground text-lg font-bold'>More Info</h3>
                        {info.is_verified && (
                            <span className='bg-primary-soft text-primary inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium'>
                                <BadgeCheck className='h-3.5 w-3.5' aria-hidden /> Verified
                            </span>
                        )}
                    </div>
                    <button
                        type='button'
                        onClick={onClose}
                        aria-label='Close'
                        className='text-muted-foreground hover:bg-surface-2 cursor-pointer rounded-full p-1 transition-colors duration-[150ms]'
                    >
                        <X className='h-5 w-5' aria-hidden />
                    </button>
                </div>

                {info.description && (
                    <p className='text-muted-foreground text-sm whitespace-pre-line'>
                        {info.description}
                    </p>
                )}

                {stats.length > 0 && (
                    <div className='mt-4 grid grid-cols-2 gap-2'>
                        {stats.map((stat) => (
                            <Stat key={stat.label} label={stat.label} value={stat.value} />
                        ))}
                    </div>
                )}

                <div className='mt-4 flex flex-col gap-2'>
                    {info.channel_url && (
                        <a
                            href={info.channel_url}
                            target='_blank'
                            rel='noopener noreferrer'
                            className='border-border text-foreground hover:border-primary/30 hover:text-primary flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition-colors duration-[150ms]'
                        >
                            <span className='flex items-center gap-2'>
                                <Globe className='text-muted-foreground h-4 w-4' aria-hidden />
                                {artistName}
                                {info.handle && (
                                    <span className='text-muted-foreground text-xs'>
                                        {info.handle}
                                    </span>
                                )}
                            </span>
                            <ExternalLink className='h-4 w-4 shrink-0' aria-hidden />
                        </a>
                    )}
                    {info.links.map((link) => (
                        <a
                            key={link}
                            href={link}
                            target='_blank'
                            rel='noopener noreferrer'
                            className='border-border text-foreground hover:border-primary/30 hover:text-primary flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition-colors duration-[150ms]'
                        >
                            <span className='truncate'>{link}</span>
                            <ExternalLink className='h-4 w-4 shrink-0' aria-hidden />
                        </a>
                    ))}
                </div>
            </div>
        </div>
    )
}
