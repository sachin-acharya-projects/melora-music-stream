import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react-swc"
import path from "node:path"
import { defineConfig, type Plugin } from "vite"
import { VitePWA } from "vite-plugin-pwa"

/**
 * Dev: old `/legacy/*` bookmarks 302 to the same path at root (same-URL dual UI).
 * Mirrors nginx.conf in production.
 */
function legacyDevRedirects(): Plugin {
    return {
        name: "legacy-dev-redirects",
        configureServer(server) {
            server.middlewares.use((req, res, next) => {
                const url = req.url ?? "/"
                const pathname = url.split("?")[0] ?? "/"
                if (pathname === "/legacy" || pathname.startsWith("/legacy/")) {
                    const rest = pathname === "/legacy" ? "/" : pathname.slice("/legacy".length)
                    const target = rest.startsWith("/") ? rest : `/${rest}`
                    const qs = url.includes("?") ? url.slice(url.indexOf("?")) : ""
                    res.statusCode = 302
                    res.setHeader("Location", `${target}${qs}`)
                    res.end()
                    return
                }
                next()
            })
        },
    }
}

// https://vite.dev/config/
export default defineConfig({
    // Absolute base. A relative base ("./") broke client-side routes like
    // /auth/callback: the browser resolved ./assets/* against /auth/, the
    // server returned index.html (SPA fallback) as text/html, and module
    // scripts / the manifest failed to parse. The app is served from the
    // domain root,
    // so "/" is correct for web and mobile. Legacy and new UI trees share
    // the same paths (client switch via privacy_settings.legacy_ui).
    base: "/",
    plugins: [
        react(),
        tailwindcss(),
        legacyDevRedirects(),
        VitePWA({
            registerType: "autoUpdate",
            workbox: {
                navigateFallback: "index.html",
                navigateFallbackDenylist: [/^\/api\//],
            },
            includeAssets: ["favicon.png", "pwa-192x192.png", "pwa-512x512.png"],
            manifest: {
                name: "Melora - YouTube Music Downloader",
                short_name: "Melora",
                description: "Premium YouTube Music downloader and player",
                theme_color: "#ef4444",
                background_color: "#ffffff",
                display: "standalone",
                start_url: "/",
                icons: [
                    {
                        src: "pwa-192x192.png",
                        sizes: "192x192",
                        type: "image/png",
                    },
                    {
                        src: "pwa-512x512.png",
                        sizes: "512x512",
                        type: "image/png",
                    },
                    {
                        src: "pwa-512x512.png",
                        sizes: "512x512",
                        type: "image/png",
                        purpose: "any maskable",
                    },
                ],
            },
        }),
    ],
    resolve: {
        alias: {
            "@": path.resolve("./src"),
        },
    },
    server: {
        proxy: {
            "/media": "http://localhost:8000",
        },
    },
})
