export default function Background() {
    return (
        <div
            aria-hidden
            className='bg-background fixed inset-0 -z-50 flex items-center justify-center'
        >
            {" "}
            {/* subtle grid */}{" "}
            <div className='absolute inset-0 bg-[linear-gradient(to_right,color-mix(in_srgb,var(--border)_80%,transparent)_1px,transparent_1px),linear-gradient(to_bottom,color-mix(in_srgb,var(--border)_80%,transparent)_1px,transparent_1px)] bg-size-[48px_48px]' />{" "}
            {/* radial fade toward edges */}{" "}
            <div className='bg-background pointer-events-none absolute inset-0 mask-[radial-gradient(ellipse_at_center,transparent_25%,black_85%)]' />{" "}
        </div>
    )
}
