import { Providers } from "@/app/providers"
import { AppShell } from "@/app/shell/app-shell"
import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { registerSW } from "virtual:pwa-register"
import "@/app/index.css"

// Register service worker for PWA
registerSW({ immediate: true })

createRoot(document.getElementById("root")!).render(
    <StrictMode>
        <Providers>
            <AppShell />
        </Providers>
    </StrictMode>,
)
