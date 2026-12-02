import type { ArtistMoreInfo } from "@/shared/types"
import { ArtistStat } from "@/features/artists/components/artist-stat"
import { Dialog } from "@/shared/ui/dialog"
import { BadgeCheck, ExternalLink, Globe } from "lucide-react"
import { useState } from "react"

interface ArtistMoreInfoDialogProps {
    open: boolean
    artistName: string
    info: ArtistMoreInfo
    onClose: () => void
}

export function ArtistMoreInfoDialog({ open, artistName, info, onClose }: ArtistMoreInfoDialogProps) {
    const [descriptionExpanded, setDescriptionExpanded] = useState(false)

    const stats: { label: string; value: string }[] = []
    if (info.subscribers != null)
        stats.push({ label: "Subscribers", value: info.subscribers.toLocaleString() })
    if (info.view_count != null)
        stats.push({ label: "Total views", value: info.view_count.toLocaleString() })
    if (info.video_count != null)
        stats.push({ label: "Videos", value: info.video_count.toLocaleString() })
    if (info.country) stats.push({ label: "Country", value: info.country })

    return (
        <Dialog
            open={open}
            onOpenChange={(next) => !next && onClose()}
            title='More Info'
            description={`Details about ${artistName}`}
            className='max-h-[85vh] max-w-2xl overflow-y-auto sm:p-7'
            headerExtra={
                info.is_verified ? (
                    <span className='mt-1 inline-flex items-center gap-1 rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-600 dark:bg-blue-950 dark:text-blue-400'>
                        <BadgeCheck className='h-3.5 w-3.5' /> Verified
                    </span>
                ) : null
            }
        >
                {info.description && (
                    <section className='mt-2'>
                        <h4 className='mb-2 text-sm font-semibold text-gray-800 dark:text-gray-100'>
                            About {artistName}
                        </h4>
                        <p
                            className='text-sm leading-6 whitespace-pre-line text-gray-600 dark:text-gray-300'
                            style={
                                descriptionExpanded
                                    ? undefined
                                    : {
                                          display: "-webkit-box",
                                          WebkitBoxOrient: "vertical",
                                          WebkitLineClamp: 3,
                                          overflow: "hidden",
                                      }
                            }
                        >
                            {info.description}
                        </p>
                        {info.description.length > 220 && (
                            <button
                                type='button'
                                onClick={() => setDescriptionExpanded((expanded) => !expanded)}
                                className='mt-2 cursor-pointer text-sm font-semibold text-red-600 transition-colors hover:text-red-700 dark:text-red-400'
                            >
                                {descriptionExpanded ? "Show less" : "Show more"}
                            </button>
                        )}
                    </section>
                )}

                {stats.length > 0 && (
                    <div className='mt-4 grid grid-cols-2 gap-2'>
                        {stats.map((stat) => (
                            <ArtistStat key={stat.label} label={stat.label} value={stat.value} />
                        ))}
                    </div>
                )}

                <div className='mt-4 flex flex-col gap-2'>
                    {info.channel_url && (
                        <a
                            href={info.channel_url}
                            target='_blank'
                            rel='noopener noreferrer'
                            className='flex items-center justify-between gap-2 rounded-xl border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 transition-colors hover:border-red-200 hover:text-red-600 dark:border-white/10 dark:text-gray-200'
                        >
                            <span className='flex items-center gap-2'>
                                <Globe className='h-4 w-4 text-gray-400' />
                                {artistName}
                                {info.handle && (
                                    <span className='text-xs text-gray-400'>{info.handle}</span>
                                )}
                            </span>
                            <ExternalLink className='h-4 w-4 shrink-0' />
                        </a>
                    )}
                    {info.links.map((link) => (
                        <a
                            key={link}
                            href={link}
                            target='_blank'
                            rel='noopener noreferrer'
                            className='flex items-center justify-between gap-2 rounded-xl border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 transition-colors hover:border-red-200 hover:text-red-600 dark:border-white/10 dark:text-gray-200'
                        >
                            <span className='truncate'>{link}</span>
                            <ExternalLink className='h-4 w-4 shrink-0' />
                        </a>
                    ))}
                </div>
        </Dialog>
    )
}
