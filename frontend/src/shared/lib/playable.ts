/**
 * The player requires `created_at` as a string, but songs from artist pages,
 * providers and history may omit it. These normalise any song shape for
 * playback without changing anything else about it.
 */
export const withCreatedAt = <T extends { created_at?: string | null }>(
    song: T,
): T & { created_at: string } => ({ ...song, created_at: song.created_at ?? "" })

export const toPlayable = <T extends { created_at?: string | null }>(
    songs: T[],
): (T & { created_at: string })[] => songs.map(withCreatedAt)
