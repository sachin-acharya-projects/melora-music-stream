export interface User {
    id: string
    email: string
    username: string
    display_name: string | null
    avatar_url: string | null
    bio: string | null
    role: string
    is_active: boolean
    is_super_admin: boolean
    oauth_provider: string | null
    favorite_genres: string[]
    privacy_settings: Record<string, unknown>
    created_at: string
    updated_at: string
}

export interface AuthContextValue {
    user: User | null
    isLoading: boolean
    isAuthenticated: boolean
    login: () => void
    logout: () => Promise<void>
    refreshUser: () => Promise<void>
}
