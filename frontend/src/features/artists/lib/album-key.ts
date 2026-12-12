import type { ArtistAlbum } from "@/features/artists/types"
import { slugify } from "@/shared/lib/format"

/** URL key for an artist album (YouTube browse id, else a slug of the name). */
export const albumKey = (album: ArtistAlbum) =>
    album.id ? encodeURIComponent(album.id) : slugify(album.name)
