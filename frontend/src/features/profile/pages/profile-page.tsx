import { useAuth } from "@/features/auth"
import { ProfileCard } from "@/features/profile/components/profile-card"
import { useTitle } from "@/shared/hooks/use-title"
import { QueryState } from "@/shared/ui/query-state"
import { Spinner } from "@/shared/ui/spinner"

export default function ProfilePage() {
    useTitle("Profile")
    const { user, isLoading, logout, refreshUser } = useAuth()

    return (
        <QueryState
            query={{ isLoading, isError: !user, refetch: refreshUser }}
            loading={
                <div className='flex min-h-[60vh] items-center justify-center'>
                    <Spinner size='lg' />
                </div>
            }
            errorTitle="Couldn't load your profile"
        >
            {user && <ProfileCard user={user} onLogout={() => void logout()} />}
        </QueryState>
    )
}
