import { Button } from "@/shared/ui/button"
import { EmptyState } from "@/shared/ui/empty-state"
import { AlertTriangle, RotateCw } from "lucide-react"

interface ErrorStateProps {
    title?: string
    description?: string
    onRetry?: () => void
    className?: string
}

export function ErrorState({
    title = "Something went wrong",
    description = "We couldn't load this. Check your connection and try again.",
    onRetry,
    className,
}: ErrorStateProps) {
    return (
        <div role='alert'>
            <EmptyState
                icon={AlertTriangle}
                title={title}
                description={description}
                className={className}
                action={
                    onRetry ? (
                        <Button onClick={onRetry}>
                            <RotateCw className='h-4 w-4' aria-hidden />
                            Try again
                        </Button>
                    ) : null
                }
            />
        </div>
    )
}
