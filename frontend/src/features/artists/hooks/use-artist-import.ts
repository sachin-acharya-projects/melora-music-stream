import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { toast } from "react-toastify"

import { useImportYouTubeArtist } from "@/features/artists/hooks/use-artists"
import type { YouTubeArtist } from "@/features/artists/types"
import type { Artist } from "@/shared/types"

/** Importing YouTube artists into the library, tracking in-flight and done ids. */
export function useArtistImport() {
    const navigate = useNavigate()
    const importYouTube = useImportYouTubeArtist()
    const [importingIds, setImportingIds] = useState<Set<string>>(() => new Set())
    const [importedIds, setImportedIds] = useState<Set<string>>(() => new Set())

    const setImporting = (id: string, importing: boolean) =>
        setImportingIds((current) => {
            const next = new Set(current)
            if (importing) next.add(id)
            else next.delete(id)
            return next
        })

    const runImport = async (
        id: string,
        payload: { channel_id: string; name: string; thumbnail: string | null },
    ) => {
        setImporting(id, true)
        try {
            const imported = await importYouTube.mutateAsync(payload)
            toast.success(payload.name + " added to your library")
            return imported
        } catch {
            toast.error("Failed to import " + payload.name)
            return null
        } finally {
            setImporting(id, false)
        }
    }

    /** Open a YouTube search result: navigate if already imported, else import then open. */
    const openYouTubeArtist = async (artist: YouTubeArtist) => {
        if (importingIds.has(artist.channel_id)) return
        if (artist.is_in_library) {
            if (artist.artist_slug) void navigate(`/artists/${artist.artist_slug}`)
            return
        }
        const imported = await runImport(artist.channel_id, {
            channel_id: artist.channel_id,
            name: artist.name,
            thumbnail: artist.thumbnail || null,
        })
        if (imported) void navigate(`/artists/${imported.slug}`)
    }

    /** Import a suggested (external) artist in place. */
    const importSuggested = async (artist: Artist) => {
        if (importingIds.has(artist.id)) return
        const imported = await runImport(artist.id, {
            channel_id: artist.id,
            name: artist.name,
            thumbnail: artist.thumbnail_url,
        })
        if (imported) setImportedIds((current) => new Set(current).add(artist.id))
    }

    return { importingIds, importedIds, openYouTubeArtist, importSuggested }
}
