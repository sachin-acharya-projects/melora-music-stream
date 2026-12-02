import { Spinner } from "@/shared/ui/spinner"

export function PageSpinner() {
    return (
        <div className='flex justify-center pt-20'>
            <Spinner size='xl' className='text-primary-hover' />
        </div>
    )
}
