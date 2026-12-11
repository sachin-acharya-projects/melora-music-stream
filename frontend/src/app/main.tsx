import "@/app/index.css"

import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { registerSW } from "virtual:pwa-register"

import { Providers } from "@/app/providers"
import { AppShell } from "@/app/shell/app-shell"
import { ErrorBoundary } from "@/shared/ui/error-boundary"

// Register service worker for PWA
registerSW({ immediate: true })

createRoot(document.getElementById("root")!).render(
    <StrictMode>
        {/* Last resort for errors outside the routes (shell, player, providers). */}
        <ErrorBoundary>
            <Providers>
                <AppShell />
            </Providers>
        </ErrorBoundary>
    </StrictMode>,
)
