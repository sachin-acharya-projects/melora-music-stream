/// <reference types="vitest/config" />
import path from "node:path"

import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react-swc"
import { defineConfig } from "vite"
import { VitePWA } from "vite-plugin-pwa"

// https://vite.dev/config/
export default defineConfig({
    // Absolute base. A relative base ("./") broke client-side routes like
    // /auth/callback: the browser resolved ./assets/* against /auth/, the
    // server returned index.html (SPA fallback) as text/html, and module
    // scripts / the manifest failed to parse. The app is served from the
    // domain root,
    // so "/" is correct.
    base: "/",
    plugins: [
        react(),
        tailwindcss(),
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
            "@/app": path.resolve("./src/app"),
            "@/features": path.resolve("./src/features"),
            "@/shared": path.resolve("./src/shared"),
        },
    },
    build: {
        rollupOptions: {
            output: {
                // Long-lived vendor chunks: app deploys don't invalidate them.
                manualChunks: {
                    react: ["react", "react-dom", "react-dom/client", "react-router-dom"],
                    query: ["@tanstack/react-query", "axios"],
                    motion: ["framer-motion"],
                },
            },
        },
    },
    test: {
        environment: "jsdom",
        setupFiles: ["./src/test/setup.ts"],
        include: ["src/**/*.test.{ts,tsx}"],
        restoreMocks: true,
    },
    server: {
        proxy: {
            "/media": "http://localhost:8000",
        },
    },
})
