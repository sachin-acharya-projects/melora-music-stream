import BottomNav from "@/components/mobile-nav/bottom-nav"
import { routePaths } from "@/routes"
import { Disc3, Home, Mic2, Music2, Radio as RadioIcon } from "lucide-react"

const TABS = [
    { to: routePaths.home, end: true, label: "Home", icon: Home },
    { to: routePaths.artists, end: false, label: "Artists", icon: Mic2 },
    { to: routePaths.albums, end: false, label: "Library", icon: Disc3 },
    { to: routePaths.radio, end: false, label: "Radio", icon: RadioIcon },
    { to: routePaths.nowPlaying, end: false, label: "Now Playing", icon: Music2 },
] as const

export default function MobileTabBar() {
    return <BottomNav tabs={TABS} hideOn={[routePaths.admin]} />
}
