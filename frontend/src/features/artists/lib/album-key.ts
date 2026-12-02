import type { ArtistAlbum } from "@/features/artists/types"
import { slugify } from "@/shared/lib/format"
import type { ArtistSong } from "@/shared/types"

/** URL key for an artist album (YouTube browse id, else a slug of the name). */
export const albumKey = (album: ArtistAlbum) =>
    album.id ? encodeURIComponent(album.id) : slugify(album.name)

/** Artist songs may lack created_at; the player requires a string. */
export const toPlayableSongs = (songs: ArtistSong[]) =>
    songs.map((s) => ({ ...s, created_at: s.created_at ?? "" }))
